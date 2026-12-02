ALTER TABLE public.payments ADD COLUMN recording_request_id uuid, ADD COLUMN recording_payload jsonb, ADD COLUMN customer_assignment_history jsonb;
CREATE UNIQUE INDEX payments_recording_request ON public.payments(tenant_id,recording_request_id) WHERE recording_request_id IS NOT NULL;
CREATE FUNCTION public.record_standalone_payment(_request_id uuid,_payload jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE t uuid:=public.get_user_tenant_id(auth.uid()); p public.payments%ROWTYPE; c public.customers%ROWTYPE; r jsonb; product public.products%ROWTYPE; total numeric:=0; qty numeric; price numeric;
BEGIN
 IF auth.uid() IS NULL OR t IS NULL OR NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'staff')) THEN RAISE EXCEPTION 'Payment recording requires owner or staff access'; END IF;
 IF _request_id IS NULL OR jsonb_typeof(_payload) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid payment request'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('payment:'||t::text||_request_id::text,0));
 SELECT * INTO p FROM public.payments WHERE tenant_id=t AND recording_request_id=_request_id;
 IF FOUND THEN IF p.recording_payload IS DISTINCT FROM _payload THEN RAISE EXCEPTION 'Request already used for another payment'; END IF; RETURN p.id; END IF;
 IF _payload->>'payment_method' IS NULL OR _payload->>'payment_method' NOT IN ('cash','card','mobile_money','bank_transfer') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
 IF jsonb_typeof(_payload->'items') IS DISTINCT FROM 'array' OR jsonb_array_length(_payload->'items') NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Payment items are required'; END IF;
 IF _payload->>'customer_id' IS NOT NULL THEN SELECT * INTO c FROM public.customers WHERE id=(_payload->>'customer_id')::uuid AND tenant_id=t; IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found in this shop'; END IF; END IF;
 FOR r IN SELECT x FROM jsonb_array_elements(_payload->'items') x LOOP
  qty:=(r->>'quantity')::numeric; price:=(r->>'price')::numeric;
  IF qty IS NULL OR price IS NULL OR qty<=0 OR qty<>trunc(qty) OR qty::text IN ('NaN','Infinity','-Infinity') OR price<0 OR price::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Invalid payment item'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.products WHERE id=(r->>'product_id')::uuid AND tenant_id=t) THEN RAISE EXCEPTION 'Product not found in this shop'; END IF;
  total:=total+qty*price;
 END LOOP;
 INSERT INTO public.payments(tenant_id,amount,payment_method,payment_status,customer_id,customer_name,reference_number,notes,posted_version,amount_received,change_amount,recording_request_id,recording_payload) VALUES(t,total,_payload->>'payment_method','completed',c.id,c.name,_payload->>'reference_number',_payload->>'notes',2,total,0,_request_id,_payload) RETURNING * INTO p;
 FOR r IN SELECT x FROM jsonb_array_elements(_payload->'items') x LOOP
  SELECT * INTO product FROM public.products WHERE id=(r->>'product_id')::uuid AND tenant_id=t;
  INSERT INTO public.payment_items(payment_id,product_id,product_name,quantity,price,total_price,gross_amount,discount_amount) VALUES(p.id,product.id,product.name,(r->>'quantity')::integer,(r->>'price')::numeric,(r->>'quantity')::numeric*(r->>'price')::numeric,(r->>'quantity')::numeric*(r->>'price')::numeric,0);
 END LOOP;
 RETURN p.id;
END $$;
REVOKE ALL ON FUNCTION public.record_standalone_payment(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_standalone_payment(uuid,jsonb) TO authenticated;
CREATE FUNCTION public.assign_payment_customer(_payment_id uuid,_customer_id uuid,_new_customer jsonb DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE t uuid:=public.get_user_tenant_id(auth.uid()); p public.payments%ROWTYPE; c public.customers%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR t IS NULL OR NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'staff')) THEN RAISE EXCEPTION 'Payment assignment requires owner or staff access'; END IF;
 SELECT * INTO p FROM public.payments WHERE id=_payment_id AND tenant_id=t FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
 IF p.posted_version=1 THEN RETURN public.assign_sale_customer(_payment_id,_customer_id,_new_customer); END IF;
 IF p.posted_version IS DISTINCT FROM 2 OR p.sale_id IS NOT NULL THEN RAISE EXCEPTION 'Historical payment requires approved reconciliation'; END IF;
 IF _customer_id IS NOT NULL THEN SELECT * INTO c FROM public.customers WHERE id=_customer_id AND tenant_id=t; IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;
 ELSIF _new_customer IS NOT NULL AND p.customer_id IS NULL THEN
  IF NULLIF(trim(_new_customer->>'name'),'') IS NULL THEN RAISE EXCEPTION 'Customer name is required'; END IF;
  INSERT INTO public.customers(tenant_id,name,phone,email) VALUES(t,trim(_new_customer->>'name'),NULLIF(_new_customer->>'phone',''),NULLIF(_new_customer->>'email','')) RETURNING * INTO c;
 ELSIF _new_customer IS NOT NULL THEN SELECT * INTO c FROM public.customers WHERE id=p.customer_id AND tenant_id=t;
 END IF;
 IF p.customer_id IS NOT NULL AND p.customer_id IS DISTINCT FROM c.id THEN RAISE EXCEPTION 'Customer reassignment requires approved correction'; END IF;
 IF p.customer_id IS DISTINCT FROM c.id THEN UPDATE public.payments SET customer_id=c.id,customer_name=c.name,customer_assignment_history=COALESCE(customer_assignment_history,'[]'::jsonb)||jsonb_build_array(jsonb_build_object('previous_customer_id',p.customer_id,'customer_id',c.id,'actor_id',auth.uid(),'assigned_at',now())) WHERE id=p.id; END IF;
 RETURN jsonb_build_object('customer_id',c.id,'customer_name',c.name);
END $$;
REVOKE ALL ON FUNCTION public.assign_payment_customer(uuid,uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.assign_payment_customer(uuid,uuid,jsonb) TO authenticated;
DO $migration$ DECLARE d text; BEGIN
 SELECT pg_get_functiondef('public.guard_posted_records()'::regprocedure) INTO d;
 d:=replace(d,'COALESCE((row_data->>''posted_version'')::integer,0)=1','COALESCE((row_data->>''posted_version'')::integer,0) IN (1,2)');
 d:=replace(d,'AND posted_version=1','AND posted_version IN (1,2)'); EXECUTE d;
 SELECT pg_get_functiondef('public.guard_posting_markers()'::regprocedure) INTO d;
 d:=replace(d,'AND posted_version=1','AND posted_version IN (1,2)'); EXECUTE d;
END $migration$;