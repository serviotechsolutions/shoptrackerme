CREATE FUNCTION public.guard_posted_records() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE row_data jsonb; parent_id uuid; finalized boolean:=false;
BEGIN
 IF current_user NOT IN ('authenticated','anon') THEN IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF; END IF;
 IF TG_OP='INSERT' THEN row_data:=to_jsonb(NEW); ELSE row_data:=to_jsonb(OLD); END IF;
 IF TG_TABLE_NAME IN ('sales','payments') THEN finalized:=COALESCE((row_data->>'posted_version')::integer,0)=1;
 ELSIF TG_TABLE_NAME='transactions' THEN finalized:=EXISTS(SELECT 1 FROM public.sales WHERE id=(row_data->>'sale_id')::uuid AND posted_version=1);
 ELSIF TG_TABLE_NAME='payment_items' THEN finalized:=EXISTS(SELECT 1 FROM public.payments WHERE id=(row_data->>'payment_id')::uuid AND posted_version=1);
 ELSIF TG_TABLE_NAME='goods_received_notes' THEN finalized:=COALESCE((row_data->>'posting_version')::integer,0)=1 OR (TG_OP='INSERT' AND row_data->>'status'='approved');
  IF TG_OP='UPDATE' AND NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('approved','reversed') THEN finalized:=true; END IF;
 ELSIF TG_TABLE_NAME='grn_items' THEN finalized:=EXISTS(SELECT 1 FROM public.goods_received_notes WHERE id=(row_data->>'grn_id')::uuid AND posting_version=1);
 END IF;
 IF finalized THEN RAISE EXCEPTION 'Posted records are protected; use an audited posting or reconciliation operation'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_posted_sales BEFORE INSERT OR UPDATE OR DELETE ON public.sales FOR EACH ROW EXECUTE FUNCTION public.guard_posted_records();
CREATE TRIGGER guard_posted_payments BEFORE INSERT OR UPDATE OR DELETE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.guard_posted_records();
CREATE TRIGGER guard_posted_transactions BEFORE INSERT OR UPDATE OR DELETE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.guard_posted_records();
CREATE TRIGGER guard_posted_payment_items BEFORE INSERT OR UPDATE OR DELETE ON public.payment_items FOR EACH ROW EXECUTE FUNCTION public.guard_posted_records();
CREATE TRIGGER guard_posted_grns BEFORE INSERT OR UPDATE OR DELETE ON public.goods_received_notes FOR EACH ROW EXECUTE FUNCTION public.guard_posted_records();
CREATE TRIGGER guard_posted_grn_items BEFORE INSERT OR UPDATE OR DELETE ON public.grn_items FOR EACH ROW EXECUTE FUNCTION public.guard_posted_records();
CREATE FUNCTION public.immutable_inventory_ledger() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ BEGIN RAISE EXCEPTION 'Inventory movements are immutable; create a compensating movement'; END $$;
CREATE TRIGGER immutable_inventory_ledger BEFORE UPDATE OR DELETE ON public.inventory_movements FOR EACH ROW EXECUTE FUNCTION public.immutable_inventory_ledger();
CREATE FUNCTION public.audit_direct_inventory_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE actor uuid:=auth.uid(); prior numeric; next_cost numeric;
BEGIN
 -- Atomic posting functions create detailed movement rows themselves. Direct Data API changes are additionally audited.
 IF current_setting('role',true)='authenticated' AND (NEW.stock IS DISTINCT FROM OLD.stock OR NEW.average_cost IS DISTINCT FROM OLD.average_cost) THEN
  -- Functions called through the API also see role=authenticated, so inspect the existing posting operation via the transaction-local marker.
  IF current_setting('shoptracker.posting',true)='active' THEN RETURN NEW; END IF;
  prior:=CASE WHEN OLD.average_cost>0 THEN OLD.average_cost ELSE OLD.buying_price END;
  next_cost:=CASE WHEN NEW.average_cost>0 THEN NEW.average_cost ELSE NEW.buying_price END;
  INSERT INTO public.inventory_movements(tenant_id,product_id,operation_id,source_id,kind,quantity,previous_stock,new_stock,previous_average_cost,new_average_cost,value_change,actor_id,reason) VALUES(NEW.tenant_id,NEW.id,gen_random_uuid(),NEW.id,'manual_adjustment',NEW.stock-OLD.stock,OLD.stock,NEW.stock,prior,next_cost,NEW.stock*next_cost-OLD.stock*prior,actor,'Direct inventory adjustment');
 END IF;
 RETURN NEW;
END $$;
-- An invoker trigger instead of a client-settable marker distinguishes privileged transactional functions from direct API writes.
CREATE FUNCTION public.audit_inventory_dispatch() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE prior numeric; next_cost numeric;
BEGIN
 IF current_user='authenticated' AND (NEW.stock IS DISTINCT FROM OLD.stock OR NEW.average_cost IS DISTINCT FROM OLD.average_cost) THEN
  prior:=CASE WHEN OLD.average_cost>0 THEN OLD.average_cost ELSE OLD.buying_price END;
  next_cost:=CASE WHEN NEW.average_cost>0 THEN NEW.average_cost ELSE NEW.buying_price END;
  PERFORM public.record_direct_inventory_adjustment(NEW.tenant_id,NEW.id,NEW.stock-OLD.stock,OLD.stock,NEW.stock,prior,next_cost);
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION public.record_direct_inventory_adjustment(_tenant uuid,_product uuid,_qty numeric,_old_stock numeric,_new_stock numeric,_old_cost numeric,_new_cost numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF auth.uid() IS NULL OR _tenant IS DISTINCT FROM public.get_user_tenant_id(auth.uid()) OR NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'staff')) OR NOT EXISTS(SELECT 1 FROM public.products WHERE id=_product AND tenant_id=_tenant) THEN RAISE EXCEPTION 'Inventory adjustment not authorized'; END IF;
 INSERT INTO public.inventory_movements(tenant_id,product_id,operation_id,source_id,kind,quantity,previous_stock,new_stock,previous_average_cost,new_average_cost,value_change,actor_id,reason) VALUES(_tenant,_product,gen_random_uuid(),_product,'manual_adjustment',_qty,_old_stock,_new_stock,_old_cost,_new_cost,_new_stock*_new_cost-_old_stock*_old_cost,auth.uid(),'Direct inventory adjustment');
END $$;
REVOKE ALL ON FUNCTION public.record_direct_inventory_adjustment(uuid,uuid,numeric,numeric,numeric,numeric,numeric) FROM PUBLIC,anon,authenticated;
-- Granting execute to the helper would permit fabricated audit rows, so direct inventory mutations are blocked for newly posted products instead.
CREATE FUNCTION public.guard_direct_posted_inventory() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 IF current_user IN ('authenticated','anon') AND (NEW.stock IS DISTINCT FROM OLD.stock OR NEW.average_cost IS DISTINCT FROM OLD.average_cost) AND EXISTS(SELECT 1 FROM public.inventory_movements WHERE product_id=OLD.id) THEN RAISE EXCEPTION 'Inventory with posted movements requires an owner-reviewed adjustment; stock was not changed'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_direct_posted_inventory BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.guard_direct_posted_inventory();