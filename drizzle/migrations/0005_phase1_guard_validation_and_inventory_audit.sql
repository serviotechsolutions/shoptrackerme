CREATE OR REPLACE FUNCTION public.record_direct_inventory_adjustment(_tenant uuid,_product uuid,_qty numeric,_old_stock numeric,_new_stock numeric,_old_cost numeric,_new_cost numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF pg_trigger_depth()<>1 OR auth.uid() IS NULL OR _tenant IS DISTINCT FROM public.get_user_tenant_id(auth.uid()) OR NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'staff')) OR NOT EXISTS(SELECT 1 FROM public.products WHERE id=_product AND tenant_id=_tenant AND stock=_new_stock) THEN RAISE EXCEPTION 'Inventory adjustment not authorized'; END IF;
 INSERT INTO public.inventory_movements(tenant_id,product_id,operation_id,source_id,kind,quantity,previous_stock,new_stock,previous_average_cost,new_average_cost,value_change,actor_id,reason) VALUES(_tenant,_product,gen_random_uuid(),_product,'manual_adjustment',_qty,_old_stock,_new_stock,_old_cost,_new_cost,_new_stock*_new_cost-_old_stock*_old_cost,auth.uid(),'Direct inventory adjustment');
END $$;
GRANT EXECUTE ON FUNCTION public.record_direct_inventory_adjustment(uuid,uuid,numeric,numeric,numeric,numeric,numeric) TO authenticated;
CREATE OR REPLACE FUNCTION public.guard_direct_posted_inventory() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 IF NEW.stock<0 OR NEW.average_cost<0 THEN RAISE EXCEPTION 'Stock and inventory cost cannot be negative'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER audit_direct_inventory AFTER UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.audit_inventory_dispatch();
CREATE FUNCTION public.guard_posting_markers() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE n jsonb; o jsonb;
BEGIN
 IF current_user NOT IN ('authenticated','anon') THEN RETURN NEW; END IF;
 n:=to_jsonb(NEW); IF TG_OP='UPDATE' THEN o:=to_jsonb(OLD); END IF;
 IF (n->>'posted_version') IS NOT NULL OR (n->>'posting_version') IS NOT NULL OR n->>'checkout_request_id' IS NOT NULL OR n->>'create_request_id' IS NOT NULL THEN RAISE EXCEPTION 'Posting metadata may only be set by transactional operations'; END IF;
 IF n->>'sale_id' IS NOT NULL AND EXISTS(SELECT 1 FROM public.sales WHERE id=(n->>'sale_id')::uuid AND posted_version=1) THEN RAISE EXCEPTION 'Posted sale relationships require an audited operation'; END IF;
 IF TG_TABLE_NAME='payment_items' AND EXISTS(SELECT 1 FROM public.payments WHERE id=(n->>'payment_id')::uuid AND posted_version=1) THEN RAISE EXCEPTION 'Posted payment lines are protected'; END IF;
 IF TG_TABLE_NAME='grn_items' AND EXISTS(SELECT 1 FROM public.goods_received_notes WHERE id=(n->>'grn_id')::uuid AND posting_version=1) THEN RAISE EXCEPTION 'Posted receipt lines are protected'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_sales_markers BEFORE INSERT OR UPDATE ON public.sales FOR EACH ROW EXECUTE FUNCTION public.guard_posting_markers();
CREATE TRIGGER guard_payments_markers BEFORE INSERT OR UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.guard_posting_markers();
CREATE TRIGGER guard_transaction_markers BEFORE INSERT OR UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.guard_posting_markers();
CREATE TRIGGER guard_payment_item_markers BEFORE INSERT OR UPDATE ON public.payment_items FOR EACH ROW EXECUTE FUNCTION public.guard_posting_markers();
CREATE TRIGGER guard_grn_markers BEFORE INSERT OR UPDATE ON public.goods_received_notes FOR EACH ROW EXECUTE FUNCTION public.guard_posting_markers();
CREATE TRIGGER guard_grn_item_markers BEFORE INSERT OR UPDATE ON public.grn_items FOR EACH ROW EXECUTE FUNCTION public.guard_posting_markers();
REVOKE ALL ON FUNCTION public.audit_direct_inventory_change() FROM PUBLIC,anon,authenticated;
COMMENT ON FUNCTION public.audit_direct_inventory_change() IS 'Unused prototype; no trigger references this function. Direct changes are audited through audit_inventory_dispatch.';