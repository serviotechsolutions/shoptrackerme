CREATE TABLE public.inventory_movements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.tenants(id), product_id uuid NOT NULL REFERENCES public.products(id), operation_id uuid NOT NULL, source_id uuid NOT NULL, kind text NOT NULL, quantity numeric NOT NULL, previous_stock numeric NOT NULL, new_stock numeric NOT NULL, previous_average_cost numeric NOT NULL, new_average_cost numeric NOT NULL, value_change numeric NOT NULL, actor_id uuid NOT NULL, reason text, metadata jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT clock_timestamp(), sequence_id bigint GENERATED ALWAYS AS IDENTITY, UNIQUE(operation_id,product_id,source_id,kind)
);
GRANT SELECT ON public.inventory_movements TO authenticated;
GRANT ALL ON public.inventory_movements TO service_role;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY movements_tenant_read ON public.inventory_movements FOR SELECT TO authenticated USING (tenant_id=(select public.get_user_tenant_id((select auth.uid()))));
CREATE INDEX inventory_movements_product_sequence ON public.inventory_movements(product_id,sequence_id DESC);
CREATE INDEX inventory_movements_tenant_date ON public.inventory_movements(tenant_id,created_at DESC);
ALTER TABLE public.sales ADD COLUMN checkout_request_id uuid, ADD COLUMN checkout_payload jsonb, ADD COLUMN checkout_result jsonb, ADD COLUMN posted_version integer, ADD COLUMN invoice_number text;
CREATE UNIQUE INDEX sales_checkout_request ON public.sales(tenant_id,checkout_request_id) WHERE checkout_request_id IS NOT NULL;
ALTER TABLE public.transactions ADD COLUMN customer_id uuid REFERENCES public.customers(id);
ALTER TABLE public.payments ADD COLUMN amount_received numeric, ADD COLUMN change_amount numeric, ADD COLUMN posted_version integer;
ALTER TABLE public.payment_items ADD COLUMN gross_amount numeric, ADD COLUMN discount_amount numeric;
CREATE TABLE public.payment_components (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.tenants(id), payment_id uuid NOT NULL REFERENCES public.payments(id), payment_method text NOT NULL, amount numeric NOT NULL CHECK(amount>=0), tendered_amount numeric NOT NULL CHECK(tendered_amount>=0), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_components TO authenticated;
GRANT ALL ON public.payment_components TO service_role;
ALTER TABLE public.payment_components ENABLE ROW LEVEL SECURITY;
CREATE POLICY components_tenant_read ON public.payment_components FOR SELECT TO authenticated USING (tenant_id=(select public.get_user_tenant_id((select auth.uid()))));
CREATE INDEX payment_components_payment ON public.payment_components(payment_id);
CREATE INDEX payment_components_tenant ON public.payment_components(tenant_id);
CREATE TABLE public.sale_customer_assignments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.tenants(id), sale_id uuid NOT NULL REFERENCES public.sales(id), previous_customer_id uuid, customer_id uuid, actor_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sale_customer_assignments TO authenticated;
GRANT ALL ON public.sale_customer_assignments TO service_role;
ALTER TABLE public.sale_customer_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY assignments_tenant_read ON public.sale_customer_assignments FOR SELECT TO authenticated USING (tenant_id=(select public.get_user_tenant_id((select auth.uid()))));
CREATE INDEX sale_customer_assignments_sale ON public.sale_customer_assignments(sale_id);
CREATE INDEX sale_customer_assignments_tenant ON public.sale_customer_assignments(tenant_id);
CREATE FUNCTION public.post_checkout(_request_id uuid,_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE
 u uuid:=auth.uid(); t uuid; adm boolean; prior public.sales%ROWTYPE; p public.products%ROWTYPE; c public.customers%ROWTYPE; promo public.promotions%ROWTYPE; pc public.promo_codes%ROWTYPE;
 line jsonb; component jsonb; lines jsonb:='[]'; result jsonb; sid uuid:=gen_random_uuid(); pid uuid:=gen_random_uuid(); txid uuid; first_tx uuid; cid uuid; cname text; method text; dtype text; dvalue numeric:=0; subtotal numeric:=0; discount numeric:=0; total numeric; profit numeric:=0; cost numeric; qty numeric; price numeric; gross numeric; net numeric; allocation numeric; allocated numeric:=0; tender numeric:=0; applied numeric:=0; part numeric; index_no integer:=0; invoice text; promo_id uuid;
BEGIN
 t:=public.get_user_tenant_id(u); adm:=public.has_role(u,'admin');
 IF u IS NULL OR t IS NULL OR NOT(adm OR public.has_role(u,'staff')) THEN RAISE EXCEPTION 'Checkout requires an authenticated owner or staff member'; END IF;
 IF _request_id IS NULL OR jsonb_typeof(_payload)<>'object' THEN RAISE EXCEPTION 'Invalid checkout request'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(t::text||_request_id::text,0));
 SELECT * INTO prior FROM public.sales WHERE tenant_id=t AND checkout_request_id=_request_id;
 IF FOUND THEN
  IF prior.checkout_payload<>_payload THEN RAISE EXCEPTION 'This request identifier was already used for a different checkout'; END IF;
  RETURN prior.checkout_result;
 END IF;
 IF jsonb_typeof(_payload->'items') IS DISTINCT FROM 'array' OR jsonb_array_length(_payload->'items') NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Checkout must contain 1 to 200 products'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(_payload->'items') x GROUP BY x->>'product_id' HAVING count(*)>1) THEN RAISE EXCEPTION 'Duplicate product lines are not allowed'; END IF;
 method:=COALESCE(_payload->>'payment_method','cash');
 IF method NOT IN ('cash','card','mobile_money','bank_transfer','other') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
 -- The existing payment constraint supports bank_transfer, not the POS other label.
 IF method='other' THEN method:='bank_transfer'; END IF;
 PERFORM 1 FROM public.products WHERE tenant_id=t AND id IN (SELECT (x->>'product_id')::uuid FROM jsonb_array_elements(_payload->'items') x) ORDER BY id FOR UPDATE;
 FOR line IN SELECT x FROM jsonb_array_elements(_payload->'items') x LOOP
  SELECT * INTO p FROM public.products WHERE id=(line->>'product_id')::uuid AND tenant_id=t;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not found in this shop'; END IF;
  qty:=(line->>'quantity')::numeric; price:=(line->>'unit_price')::numeric;
  IF qty IS NULL OR qty::text IN ('NaN','Infinity','-Infinity') OR qty<=0 OR qty<>trunc(qty) OR qty>2147483647 OR price IS NULL OR price::text IN ('NaN','Infinity','-Infinity') OR price<0 OR price<>round(price,2) THEN RAISE EXCEPTION 'Invalid product quantity or price; stock supports whole units and prices support two decimals'; END IF;
  IF p.stock<qty OR p.stock<0 THEN RAISE EXCEPTION 'Insufficient stock for %: available %, requested %',p.name,p.stock,qty; END IF;
  cost:=CASE WHEN p.average_cost>0 THEN p.average_cost ELSE p.buying_price END;
  IF cost<0 OR cost::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Invalid inventory cost'; END IF;
  IF NOT adm AND price<cost THEN RAISE EXCEPTION 'Owner approval is required to sell below current inventory cost'; END IF;
  subtotal:=subtotal+price*qty;
 END LOOP;
 dtype:=_payload->'discount'->>'kind'; dvalue:=COALESCE((_payload->'discount'->>'value')::numeric,0);
 IF dvalue::text IN ('NaN','Infinity','-Infinity') OR dvalue<0 THEN RAISE EXCEPTION 'Invalid discount'; END IF;
 IF dtype='promo' THEN
  promo_id:=(_payload->'discount'->>'id')::uuid;
  IF _payload->'discount'->>'source'='promotions' THEN
   SELECT * INTO promo FROM public.promotions WHERE id=promo_id AND tenant_id=t FOR UPDATE;
   IF NOT FOUND OR promo.start_time>now() OR (promo.end_time IS NOT NULL AND promo.end_time<now()) OR promo.status NOT IN ('active','draft') OR (promo.max_redemptions IS NOT NULL AND promo.current_redemptions>=promo.max_redemptions) THEN RAISE EXCEPTION 'Promotion is unavailable'; END IF;
   dvalue:=promo.discount_value; discount:=CASE WHEN promo.discount_type='percentage' THEN subtotal*dvalue/100 ELSE least(dvalue,subtotal) END;
  ELSIF _payload->'discount'->>'source'='promo_codes' THEN
   SELECT * INTO pc FROM public.promo_codes WHERE id=promo_id AND tenant_id=t FOR UPDATE;
   IF NOT FOUND OR NOT pc.is_active OR pc.valid_from>now() OR (pc.valid_until IS NOT NULL AND pc.valid_until<now()) OR (pc.usage_limit IS NOT NULL AND pc.times_used>=pc.usage_limit) THEN RAISE EXCEPTION 'Promo code is unavailable'; END IF;
   dvalue:=pc.discount_value; discount:=CASE WHEN pc.discount_type='percentage' THEN subtotal*dvalue/100 ELSE least(dvalue,subtotal) END;
  ELSE RAISE EXCEPTION 'Invalid promotion source'; END IF;
 ELSIF dtype='percentage' THEN
  IF dvalue>100 THEN RAISE EXCEPTION 'Percentage discount cannot exceed 100'; END IF;
  discount:=subtotal*dvalue/100;
 ELSIF dtype='fixed' THEN discount:=least(dvalue,subtotal);
 ELSIF dtype IS NOT NULL THEN RAISE EXCEPTION 'Invalid discount type'; END IF;
 discount:=round(discount,2); total:=subtotal-discount;
 IF discount<0 OR discount>subtotal OR discount::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Invalid discount'; END IF;
 IF NOT adm AND dtype IS DISTINCT FROM 'promo' AND discount>subtotal*0.10 THEN RAISE EXCEPTION 'Staff discounts are limited to 10 percent'; END IF;
 IF _payload->>'customer_id' IS NOT NULL THEN
  cid:=(_payload->>'customer_id')::uuid;
  SELECT * INTO c FROM public.customers WHERE id=cid AND tenant_id=t;
  IF NOT FOUND OR c.status='blocked' THEN RAISE EXCEPTION 'Customer not available in this shop'; END IF;
  cname:=c.name;
 ELSIF NULLIF(trim(_payload->>'new_customer_name'),'') IS NOT NULL THEN
  cname:=trim(_payload->>'new_customer_name');
  IF length(cname)>255 THEN RAISE EXCEPTION 'Customer name is too long'; END IF;
  INSERT INTO public.customers(tenant_id,name) VALUES(t,cname) RETURNING id INTO cid;
 ELSE cname:=NULLIF(trim(_payload->>'customer_name'),''); END IF;
 IF _payload->'components' IS NOT NULL THEN
  IF jsonb_typeof(_payload->'components')<>'array' OR jsonb_array_length(_payload->'components') NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Invalid payment components'; END IF;
  FOR component IN SELECT x FROM jsonb_array_elements(_payload->'components') x LOOP
   part:=(component->>'amount')::numeric;
   IF part IS NULL OR part<0 OR part::text IN ('NaN','Infinity','-Infinity') OR component->>'method' NOT IN ('cash','card','mobile_money','bank_transfer') OR component->>'method' IS NULL THEN RAISE EXCEPTION 'Invalid payment component'; END IF;
   tender:=tender+part;
  END LOOP;
 ELSE tender:=COALESCE((_payload->>'amount_received')::numeric,total); END IF;
 IF tender IS NULL OR tender::text IN ('NaN','Infinity','-Infinity') OR tender<total THEN RAISE EXCEPTION 'Payment received is below the sale total; credit sales require an approved policy'; END IF;
 IF tender>total AND _payload->'components' IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(_payload->'components') x WHERE x->>'method'='cash' AND (x->>'amount')::numeric>=tender-total) THEN RAISE EXCEPTION 'Change must be funded by cash tender'; END IF;
 invoice:='INV-'||to_char(now(),'YYYYMMDD')||'-'||upper(substr(sid::text,1,8));
 INSERT INTO public.sales(id,tenant_id,created_by,customer_id,customer_name,payment_method,subtotal,discount_amount,total_amount,profit,checkout_request_id,checkout_payload,posted_version,invoice_number) VALUES(sid,t,u,cid,cname,method,subtotal,discount,total,0,_request_id,_payload,1,invoice);
 INSERT INTO public.payments(id,tenant_id,sale_id,amount,payment_method,payment_status,customer_id,customer_name,amount_received,change_amount,posted_version,notes) VALUES(pid,t,sid,total,method,CASE WHEN COALESCE((_payload->>'pending_customer')::boolean,false) AND cid IS NULL AND cname IS NULL THEN 'pending_customer' ELSE 'completed' END,cid,cname,tender,tender-total,1,'Atomic POS sale');
 FOR line IN SELECT x FROM jsonb_array_elements(_payload->'items') x LOOP
  index_no:=index_no+1; qty:=(line->>'quantity')::numeric; price:=(line->>'unit_price')::numeric;
  SELECT * INTO p FROM public.products WHERE id=(line->>'product_id')::uuid AND tenant_id=t;
  cost:=CASE WHEN p.average_cost>0 THEN p.average_cost ELSE p.buying_price END; gross:=price*qty;
  allocation:=CASE WHEN index_no=jsonb_array_length(_payload->'items') THEN discount-allocated WHEN subtotal=0 THEN 0 ELSE round(discount*gross/subtotal,2) END; allocated:=allocated+allocation; net:=gross-allocation;
  INSERT INTO public.transactions(tenant_id,sale_id,customer_id,product_id,product_name,quantity,unit_price,total_amount,profit,average_cost_at_sale,payment_method,created_by,discount_type,discount_value,discount_amount,promo_code) VALUES(t,sid,cid,p.id,p.name,qty::integer,price,net,net-cost*qty,cost,method,u,dtype,dvalue,allocation,CASE WHEN dtype='promo' THEN COALESCE(promo.promo_code,pc.code) ELSE NULL END) RETURNING id INTO txid;
  first_tx:=COALESCE(first_tx,txid); profit:=profit+net-cost*qty;
  INSERT INTO public.payment_items(payment_id,product_id,product_name,quantity,price,total_price,gross_amount,discount_amount) VALUES(pid,p.id,p.name,qty::integer,net/qty,net,gross,allocation);
  UPDATE public.products SET stock=stock-qty::integer WHERE id=p.id;
  INSERT INTO public.inventory_movements(tenant_id,product_id,operation_id,source_id,kind,quantity,previous_stock,new_stock,previous_average_cost,new_average_cost,value_change,actor_id) VALUES(t,p.id,_request_id,txid,'sale',-qty,p.stock,p.stock-qty,cost,cost,-cost*qty,u);
  lines:=lines||jsonb_build_array(jsonb_build_object('product_id',p.id,'product_name',p.name,'quantity',qty,'unit_price',price,'total_amount',net,'discount_amount',allocation,'average_cost_at_sale',cost));
 END LOOP;
 IF _payload->'components' IS NOT NULL THEN
  FOR component IN SELECT x FROM jsonb_array_elements(_payload->'components') x LOOP
   part:=(component->>'amount')::numeric;
   allocation:=CASE WHEN component->>'method'='cash' AND applied=0 THEN tender-total ELSE 0 END;
   IF allocation>0 THEN applied:=allocation; END IF;
   INSERT INTO public.payment_components(tenant_id,payment_id,payment_method,amount,tendered_amount) VALUES(t,pid,component->>'method',part-allocation,part);
  END LOOP;
 ELSE INSERT INTO public.payment_components(tenant_id,payment_id,payment_method,amount,tendered_amount) VALUES(t,pid,method,total,tender); END IF;
 IF promo.id IS NOT NULL THEN
  UPDATE public.promotions SET current_redemptions=current_redemptions+1,status='active' WHERE id=promo.id;
  INSERT INTO public.promotion_redemptions(promotion_id,tenant_id,customer_id,transaction_id,discount_amount) VALUES(promo.id,t,cid,first_tx,discount);
 ELSIF pc.id IS NOT NULL THEN UPDATE public.promo_codes SET times_used=times_used+1 WHERE id=pc.id; END IF;
 result:=jsonb_build_object('sale_id',sid,'payment_id',pid,'invoice_number',invoice,'subtotal',subtotal,'discount',discount,'total',total,'profit',profit,'customer_id',cid,'customer_name',cname,'payment_method',method,'amount_received',tender,'change',tender-total,'created_at',now(),'items',lines);
 UPDATE public.sales SET profit=post_checkout.profit,checkout_result=result WHERE id=sid;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.post_checkout(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.post_checkout(uuid,jsonb) TO authenticated;
CREATE FUNCTION public.assign_sale_customer(_payment_id uuid,_customer_id uuid,_new_customer jsonb DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE u uuid:=auth.uid(); t uuid; p public.payments%ROWTYPE; s public.sales%ROWTYPE; c public.customers%ROWTYPE;
BEGIN
 t:=public.get_user_tenant_id(u);
 IF u IS NULL OR t IS NULL OR NOT(public.has_role(u,'admin') OR public.has_role(u,'staff')) THEN RAISE EXCEPTION 'Customer assignment requires owner or staff access'; END IF;
 SELECT * INTO p FROM public.payments WHERE id=_payment_id AND tenant_id=t FOR UPDATE;
 IF NOT FOUND OR p.posted_version IS DISTINCT FROM 1 OR p.sale_id IS NULL THEN RAISE EXCEPTION 'Legacy payment requires approved reconciliation; no historical links were changed'; END IF;
 SELECT * INTO s FROM public.sales WHERE id=p.sale_id AND tenant_id=t FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Linked sale not found'; END IF;
 IF _customer_id IS NOT NULL THEN SELECT * INTO c FROM public.customers WHERE id=_customer_id AND tenant_id=t; IF NOT FOUND OR c.status='blocked' THEN RAISE EXCEPTION 'Customer not available in this shop'; END IF;
 ELSIF _new_customer IS NOT NULL AND s.customer_id IS NULL THEN
  IF NULLIF(trim(_new_customer->>'name'),'') IS NULL OR length(_new_customer->>'name')>255 THEN RAISE EXCEPTION 'Invalid customer name'; END IF;
  INSERT INTO public.customers(tenant_id,name,phone,email) VALUES(t,trim(_new_customer->>'name'),NULLIF(_new_customer->>'phone',''),NULLIF(_new_customer->>'email','')) RETURNING * INTO c;
 ELSIF _new_customer IS NOT NULL THEN SELECT * INTO c FROM public.customers WHERE id=s.customer_id AND tenant_id=t; END IF;
 IF s.customer_id IS NOT NULL AND s.customer_id IS DISTINCT FROM c.id THEN RAISE EXCEPTION 'Reassignment requires an approved correction; original customer preserved'; END IF;
 IF s.customer_id IS DISTINCT FROM c.id OR p.payment_status='pending_customer' THEN
  INSERT INTO public.sale_customer_assignments(tenant_id,sale_id,previous_customer_id,customer_id,actor_id) VALUES(t,s.id,s.customer_id,c.id,u);
  UPDATE public.sales SET customer_id=c.id,customer_name=c.name WHERE id=s.id;
  UPDATE public.transactions SET customer_id=c.id WHERE sale_id=s.id AND tenant_id=t;
  UPDATE public.payments SET customer_id=c.id,customer_name=c.name,customer_phone=c.phone,payment_status='completed' WHERE id=p.id;
  UPDATE public.promotion_redemptions SET customer_id=c.id WHERE transaction_id IN (SELECT id FROM public.transactions WHERE sale_id=s.id AND tenant_id=t);
 END IF;
 RETURN jsonb_build_object('sale_id',s.id,'customer_id',c.id,'customer_name',c.name);
END $$;
REVOKE ALL ON FUNCTION public.assign_sale_customer(uuid,uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.assign_sale_customer(uuid,uuid,jsonb) TO authenticated;