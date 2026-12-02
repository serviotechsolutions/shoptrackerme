DO $migration$ DECLARE d text; BEGIN
 SELECT pg_get_functiondef('public.approve_goods_receipt(uuid)'::regprocedure) INTO d;
 d:=replace(d,'CASE WHEN p.average_cost>0 THEN p.average_cost ELSE COALESCE(p.last_purchase_price,p.buying_price,0) END','CASE WHEN p.average_cost>0 OR EXISTS(SELECT 1 FROM public.inventory_movements WHERE product_id=p.id AND kind=''grn_receipt'') THEN p.average_cost ELSE COALESCE(p.last_purchase_price,p.buying_price,0) END');
 EXECUTE d;
END $migration$;