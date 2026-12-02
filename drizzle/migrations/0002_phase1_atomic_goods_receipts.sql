ALTER TABLE public.products ADD COLUMN unit text;
ALTER TABLE public.grn_items ADD COLUMN unit text, ADD COLUMN category text;
ALTER TABLE public.goods_received_notes ADD COLUMN posting_version integer, ADD COLUMN posting_result jsonb, ADD COLUMN reversal_result jsonb, ADD COLUMN create_request_id uuid, ADD COLUMN create_payload jsonb;
CREATE UNIQUE INDEX grn_create_request ON public.goods_received_notes(tenant_id,create_request_id) WHERE create_request_id IS NOT NULL;
CREATE INDEX grn_items_po_line ON public.grn_items(purchase_order_item_id);
CREATE INDEX grn_items_parent ON public.grn_items(grn_id);
CREATE TABLE public.inventory_adjustment_requests(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL REFERENCES public.tenants(id),grn_id uuid NOT NULL REFERENCES public.goods_received_notes(id),actor_id uuid NOT NULL,reason text NOT NULL,proposal jsonb NOT NULL,status text NOT NULL DEFAULT 'awaiting_review',created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.inventory_adjustment_requests TO authenticated;
GRANT ALL ON public.inventory_adjustment_requests TO service_role;
ALTER TABLE public.inventory_adjustment_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY adjustment_owner_read ON public.inventory_adjustment_requests FOR SELECT TO authenticated USING(tenant_id=(select public.get_user_tenant_id((select auth.uid()))) AND (select public.has_role((select auth.uid()),'admin')));
CREATE INDEX inventory_adjustment_requests_tenant ON public.inventory_adjustment_requests(tenant_id,created_at DESC);
CREATE INDEX inventory_adjustment_requests_grn ON public.inventory_adjustment_requests(grn_id);
CREATE FUNCTION public.refresh_po_receipts(_po uuid,_tenant uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE all_done boolean; any_done boolean;
BEGIN
 IF _po IS NULL THEN RETURN; END IF;
 SELECT bool_and(received>=quantity),bool_or(received>0) INTO all_done,any_done FROM (SELECT pi.quantity,COALESCE((SELECT sum(gi.received_quantity) FROM public.grn_items gi JOIN public.goods_received_notes g ON g.id=gi.grn_id WHERE gi.purchase_order_item_id=pi.id AND g.status='approved' AND g.tenant_id=_tenant),0) AS received FROM public.purchase_order_items pi WHERE pi.purchase_order_id=_po) x;
 UPDATE public.purchase_orders SET status=CASE WHEN all_done THEN 'received' WHEN any_done THEN 'partially_received' ELSE 'approved' END,received_at=CASE WHEN all_done THEN COALESCE(received_at,now()) ELSE NULL END WHERE id=_po AND tenant_id=_tenant AND status IN ('approved','partially_received','received');
END $$;
REVOKE ALL ON FUNCTION public.refresh_po_receipts(uuid,uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.approve_goods_receipt(_grn uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE u uuid:=auth.uid(); t uuid; g public.goods_received_notes%ROWTYPE; po public.purchase_orders%ROWTYPE; r public.grn_items%ROWTYPE; pi public.purchase_order_items%ROWTYPE; p public.products%ROWTYPE; cat public.supplier_products%ROWTYPE; pr public.category_pricing_rules%ROWTYPE; shop public.tenants%ROWTYPE; product_id uuid; match_count integer; created integer:=0; prev numeric; avg numeric; prior numeric; total numeric:=0; reviews jsonb:='[]'; op uuid:=gen_random_uuid(); strategy text; margin numeric; markup numeric; fixed numeric; step numeric; suggestion numeric; resolved_unit text; resolved_category text;
BEGIN
 t:=public.get_user_tenant_id(u);
 IF u IS NULL OR t IS NULL OR NOT public.has_role(u,'admin') THEN RAISE EXCEPTION 'Only the shop owner can approve goods receipts'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('procurement:'||t::text,0));
 SELECT * INTO g FROM public.goods_received_notes WHERE id=_grn AND tenant_id=t FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Goods receipt not found in this shop'; END IF;
 IF g.status='approved' THEN
  IF g.posting_version=1 THEN RETURN g.posting_result; END IF;
  RAISE EXCEPTION 'Legacy receipt is already approved; reconciliation is required before any correction';
 END IF;
 IF g.status<>'draft' THEN RAISE EXCEPTION 'Only draft receipts can be approved'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=g.supplier_id AND tenant_id=t) THEN RAISE EXCEPTION 'Supplier not found in this shop'; END IF;
 IF g.purchase_order_id IS NOT NULL THEN
  SELECT * INTO po FROM public.purchase_orders WHERE id=g.purchase_order_id AND tenant_id=t FOR UPDATE;
  IF NOT FOUND OR po.status NOT IN ('approved','partially_received','received') OR po.supplier_id IS DISTINCT FROM g.supplier_id THEN RAISE EXCEPTION 'Purchase order must be approved and match this supplier and shop'; END IF;
 END IF;
 PERFORM 1 FROM public.grn_items WHERE grn_id=g.id ORDER BY id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.grn_items WHERE grn_id=g.id AND received_quantity>0) THEN RAISE EXCEPTION 'No received quantities'; END IF;
 IF EXISTS(SELECT 1 FROM public.grn_items WHERE grn_id=g.id GROUP BY purchase_order_item_id HAVING purchase_order_item_id IS NOT NULL AND count(*)>1) THEN RAISE EXCEPTION 'Duplicate purchase order lines'; END IF;
 -- Resolve all product identities before acquiring product locks, under the shop procurement lock.
 FOR r IN SELECT * FROM public.grn_items WHERE grn_id=g.id ORDER BY id LOOP
  IF r.received_quantity<0 OR r.unit_cost<0 OR r.unit_cost::text IN ('NaN','Infinity','-Infinity') OR NULLIF(trim(r.product_name),'') IS NULL THEN RAISE EXCEPTION 'Invalid receipt line'; END IF;
  IF r.received_quantity=0 THEN CONTINUE; END IF;
  pi:=NULL; cat:=NULL;
  IF g.purchase_order_id IS NOT NULL THEN
   SELECT * INTO pi FROM public.purchase_order_items WHERE id=r.purchase_order_item_id AND purchase_order_id=g.purchase_order_id FOR UPDATE;
   IF NOT FOUND OR (pi.product_id IS NOT NULL AND r.product_id IS NOT NULL AND pi.product_id<>r.product_id) THEN RAISE EXCEPTION 'Receipt line does not match the purchase order'; END IF;
   SELECT COALESCE(sum(gi.received_quantity),0) INTO prior FROM public.grn_items gi JOIN public.goods_received_notes gh ON gh.id=gi.grn_id WHERE gi.purchase_order_item_id=pi.id AND gh.status='approved' AND gh.tenant_id=t;
   IF prior+r.received_quantity>pi.quantity AND NOT r.excess_accepted THEN RAISE EXCEPTION 'Excess delivery requires explicit acceptance'; END IF;
   IF r.unit_cost<>pi.unit_cost THEN RAISE EXCEPTION 'Receipt cost must match the purchase order cost snapshot'; END IF;
   UPDATE public.grn_items SET previously_received=prior,ordered_quantity=pi.quantity WHERE id=r.id;
  ELSIF r.purchase_order_item_id IS NOT NULL THEN RAISE EXCEPTION 'Receipt line has a purchase order reference without a parent order'; END IF;
  IF pi.supplier_product_id IS NOT NULL THEN
   SELECT * INTO cat FROM public.supplier_products WHERE id=pi.supplier_product_id AND supplier_id=g.supplier_id AND tenant_id=t;
   IF NOT FOUND THEN RAISE EXCEPTION 'Supplier catalogue reference is invalid'; END IF;
  ELSE
   SELECT * INTO cat FROM public.supplier_products WHERE supplier_id=g.supplier_id AND tenant_id=t AND lower(trim(name))=lower(trim(r.product_name)) ORDER BY id LIMIT 1;
  END IF;
  resolved_unit:=COALESCE(pi.unit,r.unit,cat.unit,'piece'); resolved_category:=COALESCE(pi.category,r.category,'Others');
  product_id:=COALESCE(r.product_id,pi.product_id,cat.product_id);
  IF product_id IS NULL THEN
   SELECT count(*),(array_agg(id))[1] INTO match_count,product_id FROM public.products WHERE tenant_id=t AND lower(trim(name))=lower(trim(r.product_name));
   IF match_count>1 THEN RAISE EXCEPTION 'Ambiguous product name %; link the correct inventory product first',r.product_name; END IF;
   IF match_count=0 THEN
    INSERT INTO public.products(tenant_id,name,buying_price,selling_price,stock,average_cost,category,unit,image_url,preferred_supplier_id) VALUES(t,trim(r.product_name),r.unit_cost,0,0,r.unit_cost,resolved_category,resolved_unit,cat.image_url,g.supplier_id) RETURNING id INTO product_id; created:=created+1;
   END IF;
  END IF;
  IF NOT EXISTS(SELECT 1 FROM public.products WHERE id=product_id AND tenant_id=t) THEN RAISE EXCEPTION 'Product not found in this shop'; END IF;
  UPDATE public.grn_items SET product_id=approve_goods_receipt.product_id,unit=resolved_unit,category=resolved_category,total_cost=received_quantity*unit_cost WHERE id=r.id;
  IF pi.id IS NOT NULL AND pi.product_id IS NULL THEN UPDATE public.purchase_order_items SET product_id=approve_goods_receipt.product_id WHERE id=pi.id; END IF;
 END LOOP;
 PERFORM 1 FROM public.products WHERE tenant_id=t AND id IN (SELECT gi.product_id FROM public.grn_items gi WHERE gi.grn_id=g.id) ORDER BY id FOR UPDATE;
 SELECT * INTO shop FROM public.tenants WHERE id=t;
 FOR r IN SELECT * FROM public.grn_items WHERE grn_id=g.id AND received_quantity>0 ORDER BY product_id,id LOOP
  SELECT * INTO p FROM public.products WHERE id=r.product_id AND tenant_id=t;
  IF p.stock<0 THEN RAISE EXCEPTION 'Negative stock requires reconciliation'; END IF;
  prev:=CASE WHEN p.average_cost>0 THEN p.average_cost ELSE COALESCE(p.last_purchase_price,p.buying_price,0) END;
  avg:=(p.stock*prev+r.received_quantity*r.unit_cost)/(p.stock+r.received_quantity);
  IF p.stock::bigint+r.received_quantity>2147483647 THEN RAISE EXCEPTION 'Stock exceeds supported range'; END IF;
  SELECT * INTO pr FROM public.category_pricing_rules WHERE tenant_id=t AND category=COALESCE(p.category,r.category);
  strategy:=COALESCE(p.pricing_strategy,pr.pricing_strategy,shop.default_pricing_strategy,'suggested'); margin:=least(99,greatest(0,COALESCE(p.target_profit_margin,pr.min_profit_margin,shop.min_profit_margin,20))); markup:=COALESCE(p.markup_pct,pr.markup_pct,shop.default_markup_pct,25); fixed:=COALESCE(p.fixed_profit,pr.fixed_profit,shop.default_fixed_profit,0); step:=shop.price_rounding;
  suggestion:=CASE strategy WHEN 'fixed_markup' THEN avg*(1+markup/100) WHEN 'fixed_profit' THEN avg+fixed WHEN 'suggested' THEN avg/(1-margin/100) ELSE NULL END;
  IF suggestion IS NOT NULL THEN suggestion:=CASE WHEN step>0 THEN round(suggestion/step)*step ELSE round(suggestion) END; END IF;
  UPDATE public.products SET stock=p.stock+r.received_quantity,average_cost=avg,last_purchase_price=r.unit_cost,last_purchase_date=now(),category=COALESCE(NULLIF(category,''),r.category),unit=COALESCE(unit,r.unit),preferred_supplier_id=COALESCE(preferred_supplier_id,g.supplier_id),image_url=COALESCE(image_url,(SELECT sp.image_url FROM public.supplier_products sp WHERE sp.tenant_id=t AND sp.supplier_id=g.supplier_id AND lower(trim(sp.name))=lower(trim(r.product_name)) ORDER BY sp.id LIMIT 1)),suggested_selling_price=COALESCE(suggestion,suggested_selling_price) WHERE id=p.id;
  INSERT INTO public.product_purchase_history(tenant_id,product_id,supplier_id,grn_id,purchase_order_id,quantity,unit_cost,previous_stock,previous_average_cost,new_stock,new_average_cost) VALUES(t,p.id,g.supplier_id,g.id,g.purchase_order_id,r.received_quantity,r.unit_cost,p.stock,prev,p.stock+r.received_quantity,avg);
  INSERT INTO public.inventory_movements(tenant_id,product_id,operation_id,source_id,kind,quantity,previous_stock,new_stock,previous_average_cost,new_average_cost,value_change,actor_id,metadata) VALUES(t,p.id,op,r.id,'grn_receipt',r.received_quantity,p.stock,p.stock+r.received_quantity,prev,avg,r.received_quantity*r.unit_cost,u,jsonb_build_object('grn_id',g.id,'last_purchase_price',p.last_purchase_price,'last_purchase_date',p.last_purchase_date));
  total:=total+r.received_quantity*r.unit_cost;
  reviews:=reviews||jsonb_build_array(jsonb_build_object('product',to_jsonb(p),'previous_average_cost',prev,'new_average_cost',avg));
 END LOOP;
 g.posting_result:=jsonb_build_object('grn_id',g.id,'operation_id',op,'created_products',created,'reviews',reviews,'tenant_id',t);
 UPDATE public.goods_received_notes SET status='approved',approved_by=u,approved_at=now(),total_value=total,posting_version=1,posting_result=g.posting_result WHERE id=g.id;
 PERFORM public.refresh_po_receipts(g.purchase_order_id,t);
 INSERT INTO public.grn_audit_log(grn_id,tenant_id,user_id,action,details) VALUES(g.id,t,u,'approved',g.posting_result);
 RETURN g.posting_result;
END $$;
REVOKE ALL ON FUNCTION public.approve_goods_receipt(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.approve_goods_receipt(uuid) TO authenticated;
CREATE FUNCTION public.create_goods_receipt(_request_id uuid,_payload jsonb,_approve boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE u uuid:=auth.uid(); t uuid; g public.goods_received_notes%ROWTYPE; r jsonb; qty numeric; cost numeric; ordered numeric; prior numeric; result jsonb;
BEGIN
 t:=public.get_user_tenant_id(u);
 IF u IS NULL OR t IS NULL OR NOT(public.has_role(u,'admin') OR public.has_role(u,'staff')) THEN RAISE EXCEPTION 'Goods receipt creation requires owner or staff access'; END IF;
 IF _approve AND NOT public.has_role(u,'admin') THEN RAISE EXCEPTION 'Only owners can approve'; END IF;
 IF _request_id IS NULL OR jsonb_typeof(_payload) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid receipt request'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('create-grn:'||t::text||_request_id::text,0));
 SELECT * INTO g FROM public.goods_received_notes WHERE tenant_id=t AND create_request_id=_request_id;
 IF FOUND THEN
  IF g.create_payload IS DISTINCT FROM (_payload||jsonb_build_object('approve',_approve)) THEN RAISE EXCEPTION 'Request identifier already used for another receipt'; END IF;
  RETURN COALESCE(g.posting_result,jsonb_build_object('grn_id',g.id,'tenant_id',t));
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=(_payload->>'supplier_id')::uuid AND tenant_id=t) THEN RAISE EXCEPTION 'Invalid supplier'; END IF;
 IF _payload->>'purchase_order_id' IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.purchase_orders WHERE id=(_payload->>'purchase_order_id')::uuid AND tenant_id=t AND supplier_id=(_payload->>'supplier_id')::uuid AND status IN ('approved','partially_received','received')) THEN RAISE EXCEPTION 'Purchase order must be approved and belong to this supplier'; END IF;
 IF jsonb_typeof(_payload->'items') IS DISTINCT FROM 'array' OR jsonb_array_length(_payload->'items') NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Invalid receipt items'; END IF;
 INSERT INTO public.goods_received_notes(tenant_id,purchase_order_id,supplier_id,grn_number,received_by,created_by,notes,invoice_ref,delivery_note_ref,create_request_id,create_payload) VALUES(t,(_payload->>'purchase_order_id')::uuid,(_payload->>'supplier_id')::uuid,'GRN-'||upper(substr(_request_id::text,1,8)),u,u,_payload->>'notes',_payload->>'invoice_ref',_payload->>'delivery_note_ref',_request_id,_payload||jsonb_build_object('approve',_approve)) RETURNING * INTO g;
 FOR r IN SELECT x FROM jsonb_array_elements(_payload->'items') x LOOP
  qty:=(r->>'received_quantity')::numeric; cost:=(r->>'unit_cost')::numeric; ordered:=COALESCE((r->>'ordered_quantity')::numeric,0); prior:=COALESCE((r->>'previously_received')::numeric,0);
  IF qty IS NULL OR cost IS NULL OR qty::text IN ('NaN','Infinity','-Infinity') OR cost::text IN ('NaN','Infinity','-Infinity') OR qty<0 OR cost<0 OR qty<>trunc(qty) OR ordered<>trunc(ordered) OR prior<>trunc(prior) OR NULLIF(trim(r->>'product_name'),'') IS NULL THEN RAISE EXCEPTION 'Invalid receipt line; quantities must be whole units'; END IF;
  IF r->>'product_id' IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.products WHERE id=(r->>'product_id')::uuid AND tenant_id=t) THEN RAISE EXCEPTION 'Invalid product reference'; END IF;
  IF r->>'purchase_order_item_id' IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.purchase_order_items WHERE id=(r->>'purchase_order_item_id')::uuid AND purchase_order_id=g.purchase_order_id) THEN RAISE EXCEPTION 'Invalid purchase order line reference'; END IF;
  INSERT INTO public.grn_items(grn_id,purchase_order_item_id,product_id,product_name,received_quantity,ordered_quantity,previously_received,unit_cost,total_cost,excess_accepted,unit,category) VALUES(g.id,(r->>'purchase_order_item_id')::uuid,(r->>'product_id')::uuid,trim(r->>'product_name'),qty::integer,ordered::integer,prior::integer,cost,qty*cost,COALESCE((r->>'excess_accepted')::boolean,false),r->>'unit',r->>'category');
 END LOOP;
 UPDATE public.goods_received_notes SET total_value=(SELECT sum(total_cost) FROM public.grn_items WHERE grn_id=g.id) WHERE id=g.id;
 INSERT INTO public.grn_audit_log(grn_id,tenant_id,user_id,action,details) VALUES(g.id,t,u,'created_draft',jsonb_build_object('request_id',_request_id));
 IF _approve THEN RETURN public.approve_goods_receipt(g.id); END IF;
 RETURN jsonb_build_object('grn_id',g.id,'tenant_id',t);
END $$;
REVOKE ALL ON FUNCTION public.create_goods_receipt(uuid,jsonb,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_goods_receipt(uuid,jsonb,boolean) TO authenticated;
CREATE FUNCTION public.reverse_goods_receipt(_grn uuid,_reason text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE u uuid:=auth.uid(); t uuid; g public.goods_received_notes%ROWTYPE; m public.inventory_movements%ROWTYPE; p public.products%ROWTYPE; op uuid:=gen_random_uuid(); audit jsonb:='[]'; current_value numeric; prior_value numeric; restored_avg numeric;
BEGIN
 t:=public.get_user_tenant_id(u);
 IF u IS NULL OR t IS NULL OR NOT public.has_role(u,'admin') THEN RAISE EXCEPTION 'Only owners can reverse receipts'; END IF;
 IF NULLIF(trim(_reason),'') IS NULL OR length(_reason)>2000 THEN RAISE EXCEPTION 'A reversal reason is required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('procurement:'||t::text,0));
 SELECT * INTO g FROM public.goods_received_notes WHERE id=_grn AND tenant_id=t FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Receipt not found'; END IF;
 IF g.status='reversed' AND g.posting_version=1 THEN RETURN g.reversal_result; END IF;
 IF g.status<>'approved' THEN RAISE EXCEPTION 'Only approved receipts can be reversed'; END IF;
 IF g.posting_version IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'Legacy receipt has no reliable posting ledger; request owner reconciliation instead'; END IF;
 IF g.purchase_order_id IS NOT NULL THEN PERFORM 1 FROM public.purchase_orders WHERE id=g.purchase_order_id AND tenant_id=t FOR UPDATE; END IF;
 PERFORM 1 FROM public.products WHERE id IN (SELECT product_id FROM public.inventory_movements WHERE operation_id=(g.posting_result->>'operation_id')::uuid AND tenant_id=t) ORDER BY id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.inventory_movements WHERE operation_id=(g.posting_result->>'operation_id')::uuid AND kind='grn_receipt' AND tenant_id=t) THEN RAISE EXCEPTION 'Posting evidence is missing; reconciliation required'; END IF;
 FOR m IN SELECT * FROM public.inventory_movements WHERE operation_id=(g.posting_result->>'operation_id')::uuid AND kind='grn_receipt' AND tenant_id=t ORDER BY sequence_id DESC LOOP
  SELECT * INTO p FROM public.products WHERE id=m.product_id AND tenant_id=t;
  IF EXISTS(SELECT 1 FROM public.inventory_movements x WHERE x.product_id=m.product_id AND x.sequence_id>m.sequence_id AND x.operation_id<>m.operation_id AND x.operation_id<>op) THEN RAISE EXCEPTION 'Subsequent inventory movements prevent safe reversal; request an owner-reviewed adjustment'; END IF;
  IF p.stock<m.quantity OR p.stock<>m.new_stock OR abs(p.stock*p.average_cost-m.new_stock*m.new_average_cost)>0.000001 THEN RAISE EXCEPTION 'Current inventory differs from receipt evidence; reconciliation required'; END IF;
  current_value:=p.stock*p.average_cost; prior_value:=current_value-m.value_change;
  restored_avg:=CASE WHEN p.stock-m.quantity=0 THEN m.previous_average_cost ELSE prior_value/(p.stock-m.quantity) END;
  IF prior_value< -0.000001 OR restored_avg<0 THEN RAISE EXCEPTION 'Reversal would create invalid inventory valuation'; END IF;
  UPDATE public.products SET stock=(p.stock-m.quantity)::integer,average_cost=restored_avg,last_purchase_price=(m.metadata->>'last_purchase_price')::numeric,last_purchase_date=(m.metadata->>'last_purchase_date')::timestamptz WHERE id=p.id;
  INSERT INTO public.inventory_movements(tenant_id,product_id,operation_id,source_id,kind,quantity,previous_stock,new_stock,previous_average_cost,new_average_cost,value_change,actor_id,reason,metadata) VALUES(t,p.id,op,m.id,'grn_reversal',-m.quantity,p.stock,p.stock-m.quantity,p.average_cost,restored_avg,-m.value_change,u,trim(_reason),jsonb_build_object('grn_id',g.id,'original_movement_id',m.id));
  audit:=audit||jsonb_build_array(jsonb_build_object('product_id',p.id,'original_quantity',m.quantity,'reversed_quantity',m.quantity,'previous_value',current_value,'new_value',prior_value,'previous_average_cost',p.average_cost,'new_average_cost',restored_avg));
 END LOOP;
 g.reversal_result:=jsonb_build_object('grn_id',g.id,'reversal_id',op,'reason',trim(_reason),'actor_id',u,'reversed_at',now(),'movements',audit);
 UPDATE public.goods_received_notes SET status='reversed',reversed_by=u,reversed_at=now(),reversal_reason=trim(_reason),reversal_result=g.reversal_result WHERE id=g.id;
 PERFORM public.refresh_po_receipts(g.purchase_order_id,t);
 INSERT INTO public.grn_audit_log(grn_id,tenant_id,user_id,action,details) VALUES(g.id,t,u,'reversed',g.reversal_result);
 RETURN g.reversal_result;
END $$;
REVOKE ALL ON FUNCTION public.reverse_goods_receipt(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.reverse_goods_receipt(uuid,text) TO authenticated;
CREATE FUNCTION public.request_inventory_reconciliation(_grn uuid,_reason text,_proposal jsonb DEFAULT '{}'::jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE t uuid:=public.get_user_tenant_id(auth.uid()); result uuid;
BEGIN
 IF auth.uid() IS NULL OR t IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Only owners can request adjustments'; END IF;
 IF NULLIF(trim(_reason),'') IS NULL OR length(_reason)>2000 OR jsonb_typeof(_proposal)<>'object' THEN RAISE EXCEPTION 'A reason and valid proposal are required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.goods_received_notes WHERE id=_grn AND tenant_id=t) THEN RAISE EXCEPTION 'Receipt not found'; END IF;
 INSERT INTO public.inventory_adjustment_requests(tenant_id,grn_id,actor_id,reason,proposal) VALUES(t,_grn,auth.uid(),trim(_reason),_proposal) RETURNING id INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.request_inventory_reconciliation(uuid,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.request_inventory_reconciliation(uuid,text,jsonb) TO authenticated;