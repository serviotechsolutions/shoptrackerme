DO $migration$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.post_checkout(uuid,jsonb)'::regprocedure) INTO definition;
 definition:=replace(definition,E'\nDECLARE\n',E'\n<<post_checkout>>\nDECLARE\n');
 EXECUTE definition;
 SELECT pg_get_functiondef('public.approve_goods_receipt(uuid)'::regprocedure) INTO definition;
 definition:=replace(definition,E'\nDECLARE ',E'\n<<approve_goods_receipt>>\nDECLARE ');
 EXECUTE definition;
END
$migration$;