DO $migration$
DECLARE d text;
BEGIN
 SELECT pg_get_functiondef('public.post_checkout(uuid,jsonb)'::regprocedure) INTO d;
 d:=replace(d,'index_no integer:=0;','cumulative_gross numeric:=0; index_no integer:=0;');
 d:=replace(d,'allocation:=CASE WHEN index_no=jsonb_array_length(_payload->''items'') THEN discount-allocated WHEN subtotal=0 THEN 0 ELSE round(discount*gross/subtotal,2) END;','cumulative_gross:=cumulative_gross+gross; allocation:=CASE WHEN index_no=jsonb_array_length(_payload->''items'') THEN discount-allocated WHEN subtotal=0 THEN 0 ELSE round(discount*cumulative_gross/subtotal,2)-allocated END;');
 d:=replace(d,'component->>''method''=''cash'' AND applied=0','component->>''method''=''cash'' AND part>=tender-total AND applied=0');
 d:=replace(d,'CASE WHEN p.average_cost>0 THEN p.average_cost ELSE p.buying_price END','CASE WHEN p.average_cost>0 OR EXISTS(SELECT 1 FROM public.inventory_movements WHERE product_id=p.id AND kind=''grn_receipt'') THEN p.average_cost ELSE p.buying_price END');
 EXECUTE d;
END $migration$;
DROP INDEX public.grn_items_parent;