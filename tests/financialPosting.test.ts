import { before, after, test } from "node:test";
import { strict as assert } from "node:assert";
import postgres from "postgres";
import { randomUUID } from "node:crypto";

// Intentionally cannot read the managed PG* credentials or target a hosted database.
const port = Number(process.env.SHOPTRACKER_TEST_DB_PORT || 55439);
if (port !== 55439) throw new Error("Financial tests only support the isolated localhost test port.");
const sql = postgres({ host: "127.0.0.1", port, database: "postgres", username: "test_owner", ssl: false, max: 4 });
const owner = randomUUID(), staff = randomUUID(), viewer = randomUUID(), tenant = randomUUID(), otherTenant = randomUUID();
let supplier: string, customer: string;
async function actorCall(fn: string, args: unknown[], user = owner) {
  return sql.begin(async tx => {
    await tx`select set_config('request.jwt.claim.sub', ${user}, true)`;
    const placeholders = args.map((_, i) => `$${i + 1}`).join(",");
    const rows = await tx.unsafe(`select public.${fn}(${placeholders}) as result`, args as never[]);
    return rows[0].result;
  });
}
async function product(stock = 10, cost = 100, price = 200) {
  const rows = await sql`insert into products(tenant_id,name,buying_price,selling_price,stock,average_cost) values(${tenant},${randomUUID()},${cost},${price},${stock},${cost}) returning id`;
  return rows[0].id as string;
}
function payload(id: string, quantity = 1, unitPrice = 200, extra: Record<string, unknown> = {}) {
  return { items: [{ product_id: id, quantity, unit_price: unitPrice }], payment_method: "cash", ...extra };
}
async function checkout(p: unknown, request = randomUUID(), user = owner) { return actorCall("post_checkout", [request, p], user); }
async function receipt(id: string | null, qty = 10, cost = 200, extra: Record<string, unknown> = {}, approve = true, request = randomUUID()) {
  return actorCall("create_goods_receipt", [request, { supplier_id: supplier, items: [{ product_id: id, product_name: id || randomUUID(), received_quantity: qty, unit_cost: cost, unit: "piece", category: "Groceries", ...extra }] }, approve]);
}
async function state(id: string) {
  const rows = await sql`select stock,average_cost,selling_price from products where id=${id}`;
  return { stock: rows[0].stock, cost: Number(rows[0].average_cost), price: Number(rows[0].selling_price) };
}
before(async () => {
  await sql`insert into tenants(id,name) values(${tenant},'Synthetic test shop'),(${otherTenant},'Synthetic other shop')`;
  for (const [id, role] of [[owner, "admin"], [staff, "staff"], [viewer, "viewer"]]) {
    await sql`insert into profiles(id,tenant_id) values(${id},${tenant})`;
    await sql`insert into user_roles(user_id,role) values(${id},${role})`;
  }
  supplier = (await sql`insert into suppliers(tenant_id,name) values(${tenant},'Synthetic supplier') returning id`)[0].id;
  customer = (await sql`insert into customers(tenant_id,name) values(${tenant},'Synthetic customer') returning id`)[0].id;
});
after(async () => { await sql.end(); });

test("single product sale creates sale, linked transactions, payment and stock movement", async () => {
  const id = await product(); const result = await checkout(payload(id));
  assert.equal(Number(result.total), 200); assert.equal((await state(id)).stock, 9);
  assert.equal((await sql`select count(*)::int n from transactions where sale_id=${result.sale_id}`)[0].n, 1);
  assert.equal((await sql`select sale_id from payments where id=${result.payment_id}`)[0].sale_id, result.sale_id);
  assert.equal((await sql`select count(*)::int n from inventory_movements where product_id=${id} and kind='sale'`)[0].n, 1);
});
test("multiple product sale preserves every line", async () => {
  const a = await product(), b = await product();
  const result = await checkout({ items: [{product_id:a,quantity:2,unit_price:200},{product_id:b,quantity:3,unit_price:150}],payment_method:"cash" });
  assert.equal(Number(result.total),850); assert.equal(result.items.length,2); assert.equal((await state(b)).stock,7);
});
test("customer linked sale has purchases and zero outstanding after full payment", async () => {
  const result = await checkout(payload(await product(),1,200,{customer_id:customer}));
  const rows = await sql`select s.customer_id,s.total_amount-p.amount balance from sales s join payments p on p.sale_id=s.id where s.id=${result.sale_id}`;
  assert.equal(rows[0].customer_id,customer); assert.equal(Number(rows[0].balance),0);
});
test("anonymous sale retains null customer and pending identification does not change money received", async () => {
  const r = await checkout(payload(await product(),1,200,{pending_customer:true}));
  const p = (await sql`select * from payments where id=${r.payment_id}`)[0];
  assert.equal(p.customer_id,null); assert.equal(p.payment_status,"pending_customer"); assert.equal(Number(p.amount),200);
});
test("discounted sale 100 minus 10 has payment and net items of 90", async () => {
  const r = await checkout(payload(await product(10,50),1,100,{discount:{kind:"percentage",value:10}}));
  assert.equal(Number(r.total),90);
  assert.equal(Number((await sql`select sum(total_price) n from payment_items where payment_id=${r.payment_id}`)[0].n),90);
});
test("split payment preserves one header and components reconcile to 200", async () => {
  const r = await checkout(payload(await product(),1,200,{components:[{method:"cash",amount:80},{method:"card",amount:120}]}));
  assert.equal((await sql`select count(*)::int n from payments where sale_id=${r.sale_id}`)[0].n,1);
  assert.equal(Number((await sql`select sum(amount) n from payment_components where payment_id=${r.payment_id}`)[0].n),200);
});
test("split change is taken from a cash component that can fund it", async () => {
  const r=await checkout(payload(await product(),1,200,{components:[{method:'cash',amount:1},{method:'cash',amount:299}]}));
  assert.equal(Number(r.change),100);
  assert.equal(Number((await sql`select sum(amount) n from payment_components where payment_id=${r.payment_id}`)[0].n),200);
});
test("many small discounted lines never get negative discount allocations",async()=> {
  const items=[];
  for(let i=0;i<100;i++) items.push({product_id:await product(1,0,1),quantity:1,unit_price:1});
  const r=await checkout({items,payment_method:'cash',discount:{kind:'fixed',value:0.51}});
  assert.equal(Number(r.total),99.49);
  assert.equal((await sql`select count(*)::int n from transactions where sale_id=${r.sale_id} and discount_amount<0`)[0].n,0);
  assert.equal(Number((await sql`select sum(total_price) n from payment_items where payment_id=${r.payment_id}`)[0].n),99.49);
});
test("first free receipt records a zero cost snapshot rather than buying-price fallback",async()=> {
  const id=await product(0,100,200);await receipt(id,1,0);const r=await checkout(payload(id));
  assert.equal(Number((await sql`select average_cost_at_sale from transactions where sale_id=${r.sale_id}`)[0].average_cost_at_sale),0);
  assert.equal(Number(r.profit),200);
});
test("underpayment 60 against total 100 rolls back every write", async () => {
  const id=await product(10,50); await assert.rejects(checkout(payload(id,1,100,{amount_received:60})),/below the sale total/);
  assert.equal((await state(id)).stock,10); assert.equal((await sql`select count(*)::int n from transactions where product_id=${id}`)[0].n,0);
});
test("invalid payment method rolls back",async()=> {const id=await product();await assert.rejects(checkout(payload(id,1,200,{payment_method:"invalid"})),/Invalid payment/);assert.equal((await state(id)).stock,10);});
test("insufficient stock is rejected without negatives",async()=> {const id=await product(1);await assert.rejects(checkout(payload(id,2)),/Insufficient stock/);assert.equal((await state(id)).stock,1);});
test("same checkout request returns original result exactly once",async()=> {const id=await product(),request=randomUUID(),p=payload(id);const a=await checkout(p,request),b=await checkout(p,request);assert.deepEqual(a,b);assert.equal((await state(id)).stock,9);});
test("lost response followed by retry cannot create another sale",async()=> {const id=await product(),request=randomUUID(),p=payload(id);await checkout(p,request);const r=await checkout(p,request);assert.equal((await sql`select count(*)::int n from sales where checkout_request_id=${request}`)[0].n,1);assert.equal(r.items.length,1);});
test("request reused with different items is rejected",async()=> {const id=await product(),request=randomUUID();await checkout(payload(id),request);await assert.rejects(checkout(payload(id,2),request),/different checkout/);assert.equal((await state(id)).stock,9);});
test("simultaneous last-unit sales yield exactly one success",async()=> {const id=await product(1);const results=await Promise.allSettled([checkout(payload(id)),checkout(payload(id))]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.filter(r=>r.status==='rejected').length,1);assert.equal((await state(id)).stock,0);});
test("staff discount is capped at 10 percent on server",async()=> {const id=await product();await assert.rejects(checkout(payload(id,1,200,{discount:{kind:"percentage",value:11}}),randomUUID(),staff),/10 percent/);assert.equal((await state(id)).stock,10);});
test("viewer cannot sell",async()=> {await assert.rejects(checkout(payload(await product()),randomUUID(),viewer),/owner or staff/);});
test("unauthenticated checkout is rejected",async()=> {await assert.rejects(checkout(payload(await product()),randomUUID(),""),/authenticated/);});
test("wrong shop product is rejected",async()=> {const id=(await sql`insert into products(tenant_id,name,buying_price,stock) values(${otherTenant},'Other',100,10) returning id`)[0].id;await assert.rejects(checkout(payload(id)),/not found in this shop/);});
test("post-checkout assignment links existing sale/payment/lines without duplicates",async()=> {const r=await checkout(payload(await product(),1,200,{pending_customer:true}));await actorCall('assign_sale_customer',[r.payment_id,customer,null]);await actorCall('assign_sale_customer',[r.payment_id,customer,null]);assert.equal((await sql`select customer_id from transactions where sale_id=${r.sale_id}`)[0].customer_id,customer);assert.equal((await sql`select count(*)::int n from sale_customer_assignments where sale_id=${r.sale_id}`)[0].n,1);});
test("voice new customer creation rolls back on payment rejection",async()=> {const name=randomUUID();await assert.rejects(checkout(payload(await product(),1,200,{new_customer_name:name,amount_received:1})));assert.equal((await sql`select count(*)::int n from customers where name=${name}`)[0].n,0);});

for(const [label,stock,cost,receiptCost,expected] of [["first purchase",0,0,200,200],["higher cost",10,100,200,150],["lower cost",10,200,100,150]] as const) {
  test(`GRN ${label} calculates current weighted average cost`,async()=> {const id=await product(stock,cost,500);await receipt(id,10,receiptCost);assert.equal((await state(id)).cost,expected);assert.equal((await state(id)).stock,stock+10);assert.equal((await state(id)).price,500);});
}
test("missing product is created with category/unit and received cost",async()=> {const r=await receipt(null,5,123.45);assert.equal(r.created_products,1);const id=(await sql`select product_id from grn_items where grn_id=${r.grn_id}`)[0].product_id;assert.equal((await state(id)).stock,5);assert.equal((await state(id)).cost,123.45);assert.equal((await sql`select unit from products where id=${id}`)[0].unit,'piece');});
test("duplicate approval posts once",async()=> {const id=await product();const r=await receipt(id);await actorCall('approve_goods_receipt',[r.grn_id]);assert.equal((await state(id)).stock,20);assert.equal((await sql`select count(*)::int n from product_purchase_history where grn_id=${r.grn_id}`)[0].n,1);});
test("concurrent approval posts once",async()=> {const id=await product();const r=await receipt(id,10,200,{},false);await Promise.all([actorCall('approve_goods_receipt',[r.grn_id]),actorCall('approve_goods_receipt',[r.grn_id])]);assert.equal((await state(id)).stock,20);});
test("fractional receipt is rejected without truncation",async()=> {const id=await product();await assert.rejects(receipt(id,1.5),/whole units/);assert.equal((await state(id)).stock,10);});
test("staff cannot approve GRN",async()=> {const r=await receipt(await product(),10,200,{},false);await assert.rejects(actorCall('approve_goods_receipt',[r.grn_id],staff),/Only the shop owner/);});
test("reversal restores 10 at 100 from 20 at 150 and value 1000",async()=> {const id=await product(10,100),r=await receipt(id,10,200);await actorCall('reverse_goods_receipt',[r.grn_id,'Synthetic reversal']);const s=await state(id);assert.equal(s.stock,10);assert.equal(s.cost,100);assert.equal(s.stock*s.cost,1000);assert.equal((await sql`select count(*)::int n from inventory_movements where product_id=${id} and kind='grn_reversal'`)[0].n,1);});
test("reversal after consumption is blocked and sale cost unchanged",async()=> {const id=await product(10,100),r=await receipt(id,10,200);const sale=await checkout(payload(id));await assert.rejects(actorCall('reverse_goods_receipt',[r.grn_id,'Synthetic']),/Subsequent inventory/);assert.equal((await state(id)).stock,19);assert.equal(Number((await sql`select average_cost_at_sale from transactions where sale_id=${sale.sale_id}`)[0].average_cost_at_sale),150);});
test("reversal after later purchase is blocked",async()=> {const id=await product(),r=await receipt(id);await receipt(id,1,300);await assert.rejects(actorCall('reverse_goods_receipt',[r.grn_id,'Synthetic']),/Subsequent/);assert.equal((await state(id)).stock,21);});
test("duplicate and concurrent reversal compensate exactly once",async()=> {const id=await product(),r=await receipt(id);const [a,b]=await Promise.all([actorCall('reverse_goods_receipt',[r.grn_id,'Synthetic']),actorCall('reverse_goods_receipt',[r.grn_id,'Synthetic'])]);assert.deepEqual(a,b);assert.equal((await state(id)).stock,10);});
test("insufficient stock cannot be clamped during reversal",async()=> {const id=await product(),r=await receipt(id);await sql`update products set stock=0 where id=${id}`;await assert.rejects(actorCall('reverse_goods_receipt',[r.grn_id,'Synthetic']),/differs/);assert.equal((await state(id)).stock,0);});
test("legacy GRN reversal is blocked without changing original record",async()=> {const g=(await sql`insert into goods_received_notes(tenant_id,supplier_id,grn_number,status) values(${tenant},${supplier},${randomUUID()},'approved') returning id`)[0].id;await assert.rejects(actorCall('reverse_goods_receipt',[g,'Synthetic']),/Legacy/);assert.equal((await sql`select status from goods_received_notes where id=${g}`)[0].status,'approved');});
test("owner adjustment request records evidence but does not change inventory",async()=> {const id=await product(),r=await receipt(id);await actorCall('request_inventory_reconciliation',[r.grn_id,'Synthetic owner review',{quantity:10,value:2000}]);assert.equal((await state(id)).stock,20);assert.equal((await sql`select count(*)::int n from inventory_adjustment_requests where grn_id=${r.grn_id}`)[0].n,1);});

test("partial and multiple GRNs synchronize PO quantities and reversal restores partial status", async () => {
  const id = await product(0), po = (await sql`insert into purchase_orders(tenant_id,supplier_id,po_number,status) values(${tenant},${supplier},${randomUUID()},'approved') returning id`)[0].id;
  const line = (await sql`insert into purchase_order_items(purchase_order_id,product_id,product_name,quantity,unit_cost,total_cost,unit,category) values(${po},${id},'Synthetic ordered',10,200,2000,'piece','Groceries') returning id`)[0].id;
  const data = (qty: number) => ({ supplier_id: supplier, purchase_order_id: po, items: [{ product_id: id, product_name: 'Synthetic ordered', received_quantity: qty, unit_cost: 200, purchase_order_item_id: line }] });
  await actorCall('create_goods_receipt',[randomUUID(),data(4),true]);
  assert.equal((await sql`select status from purchase_orders where id=${po}`)[0].status,'partially_received');
  const second = await actorCall('create_goods_receipt',[randomUUID(),data(6),true]);
  assert.equal((await sql`select status from purchase_orders where id=${po}`)[0].status,'received');
  assert.equal((await state(id)).stock,10);
  await actorCall('reverse_goods_receipt',[second.grn_id,'Synthetic second delivery reversed']);
  assert.equal((await state(id)).stock,4);
  const order = (await sql`select status,received_at from purchase_orders where id=${po}`)[0];
  assert.equal(order.status,'partially_received'); assert.equal(order.received_at,null);
});
for (const status of ['draft','cancelled']) {
  test(`${status} PO cannot receive stock`,async()=> {
    const id=await product(), po=(await sql`insert into purchase_orders(tenant_id,supplier_id,po_number,status) values(${tenant},${supplier},${randomUUID()},${status}) returning id`)[0].id;
    await assert.rejects(actorCall('create_goods_receipt',[randomUUID(),{supplier_id:supplier,purchase_order_id:po,items:[{product_id:id,product_name:'Synthetic',received_quantity:1,unit_cost:200}]},true]),/must be approved/);
    assert.equal((await state(id)).stock,10);
  });
}
test("failed PO update rolls back GRN and stock",async()=> {
  const id=await product(), po=(await sql`insert into purchase_orders(tenant_id,supplier_id,po_number,status) values(${tenant},${supplier},${randomUUID()},'approved') returning id`)[0].id;
  const line=(await sql`insert into purchase_order_items(purchase_order_id,product_id,product_name,quantity,unit_cost,total_cost) values(${po},${id},'Synthetic',1,200,200) returning id`)[0].id;
  await sql.unsafe("create or replace function public.test_fail() returns trigger language plpgsql as $$ begin raise exception 'synthetic failure'; end $$; create trigger test_fail before update on public.purchase_orders for each row execute function public.test_fail()");
  try {await assert.rejects(actorCall('create_goods_receipt',[randomUUID(),{supplier_id:supplier,purchase_order_id:po,items:[{product_id:id,product_name:'Synthetic',received_quantity:1,unit_cost:200,purchase_order_item_id:line}]},true]),/synthetic failure/);}
  finally {await sql.unsafe('drop trigger test_fail on public.purchase_orders');}
  assert.equal((await state(id)).stock,10);
});
test("concurrent duplicate GRN creation reuses the same receipt",async()=> {
  const id=await product(), request=randomUUID(); const results=await Promise.all([receipt(id,10,200,{},true,request),receipt(id,10,200,{},true,request)]);
  assert.equal(results[0].grn_id,results[1].grn_id);assert.equal((await state(id)).stock,20);
});
test("two receipts for a new product name create one product",async()=> {
  const name=randomUUID(); const [a,b]=await Promise.all([receipt(null,2,100,{product_name:name}),receipt(null,3,200,{product_name:name})]);
  const products=await sql`select id,stock,average_cost from products where tenant_id=${tenant} and name=${name}`;
  assert.equal(products.length,1);assert.equal(products[0].stock,5);assert.equal(Number(products[0].average_cost),160);
  assert.notEqual(a.grn_id,b.grn_id);
});
test("standalone payment is idempotent, retains items, and does not sell stock",async()=> {
  const id=await product(),request=randomUUID(),p={items:[{product_id:id,quantity:1,price:200}],payment_method:'cash'};
  const a=await actorCall('record_standalone_payment',[request,p]),b=await actorCall('record_standalone_payment',[request,p]);
  assert.equal(a,b);assert.equal((await state(id)).stock,10);
  await actorCall('assign_payment_customer',[a,customer,null]);
  assert.equal((await sql`select customer_id from payments where id=${a}`)[0].customer_id,customer);
});
test("direct client cannot edit posted payment or forge posting metadata",async()=> {
  const r=await checkout(payload(await product()));
  await sql.unsafe('grant usage on schema public, auth to authenticated; grant select,insert,update,delete on all tables in schema public to authenticated');
  await assert.rejects(sql.begin(async tx=>{await tx`select set_config('request.jwt.claim.sub',${owner},true)`;await tx.unsafe('set local role authenticated');await tx`update payments set amount=1 where id=${r.payment_id}`;}),/protected|metadata/);
  await assert.rejects(sql.begin(async tx=>{await tx`select set_config('request.jwt.claim.sub',${owner},true)`;await tx.unsafe('set local role authenticated');await tx`insert into sales(tenant_id,created_by,payment_method,subtotal,total_amount,profit,posted_version) values(${tenant},${owner},'cash',1,1,0,1)`;}),/protected|metadata/);
});
test("direct inventory edit is audited and blocks later GRN reversal",async()=> {
  const id=await product(),r=await receipt(id);
  await sql.begin(async tx=>{await tx`select set_config('request.jwt.claim.sub',${owner},true)`;await tx.unsafe('set local role authenticated');await tx`update products set stock=19 where id=${id}`;});
  assert.equal((await sql`select count(*)::int n from inventory_movements where product_id=${id} and kind='manual_adjustment'`)[0].n,1);
  await assert.rejects(actorCall('reverse_goods_receipt',[r.grn_id,'Synthetic']),/Subsequent/);
});
test("inventory audit helper rejects direct fabricated ledger entries",async()=> {
  const id=await product();
  await assert.rejects(actorCall('record_direct_inventory_adjustment',[tenant,id,1,10,11,100,100]),/not authorized/);
});
test("new inventory ledger cannot be rewritten even by owner connection",async()=> {
  const id=await product();await checkout(payload(id));
  await assert.rejects(sql`update inventory_movements set quantity=0 where product_id=${id}`,/immutable/);
});

// Failure injection exists ONLY in this localhost fixture. No production hook is installed.
for(const table of ['sales','payments','transactions','payment_items','products','inventory_movements','payment_components']) {
  test(`checkout rolls back when critical ${table} write fails`,async()=> {
    const id=await product();
    await sql.unsafe(`create or replace function public.test_fail() returns trigger language plpgsql as $$ begin raise exception 'synthetic failure'; end $$; create trigger test_fail before insert or update on public.${table} for each row execute function public.test_fail()`);
    try { await assert.rejects(checkout(payload(id)),/synthetic failure/); }
    finally {await sql.unsafe(`drop trigger test_fail on public.${table}`);}
    assert.equal((await state(id)).stock,10);assert.equal((await sql`select count(*)::int n from transactions where product_id=${id}`)[0].n,0);
  });
}
for(const table of ['grn_items','product_purchase_history','inventory_movements','goods_received_notes','grn_audit_log','products']) {
  test(`GRN rolls back when critical ${table} write fails`,async()=> {
    const id=await product();const beforeCount=Number((await sql`select count(*) n from goods_received_notes`)[0].n);
    await sql.unsafe(`create or replace function public.test_fail() returns trigger language plpgsql as $$ begin raise exception 'synthetic failure'; end $$; create trigger test_fail before insert or update on public.${table} for each row execute function public.test_fail()`);
    try {await assert.rejects(receipt(id),/synthetic failure/);}
    finally {await sql.unsafe(`drop trigger test_fail on public.${table}`);}
    assert.equal((await state(id)).stock,10);assert.equal(Number((await sql`select count(*) n from goods_received_notes`)[0].n),beforeCount);
  });
}