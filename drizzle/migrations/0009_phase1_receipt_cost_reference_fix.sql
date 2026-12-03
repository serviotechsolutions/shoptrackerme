DO $migration$ DECLARE d text; BEGIN
 SELECT pg_get_functiondef('public.approve_goods_receipt(uuid)'::regprocedure) INTO d;
 d:=replace(d,'FROM public.inventory_movements WHERE product_id=p.id AND kind=''grn_receipt''','FROM public.inventory_movements im WHERE im.product_id=p.id AND im.kind=''grn_receipt''');
 EXECUTE d;
END $migration$;