import { test } from "node:test";
import { strict as assert } from "node:assert";
import { groupSaleLines } from "./saleGrouping";
test("separate linked sales made within two minutes never merge", () => {
  const line = { created_at: "2026-11-08T06:00:00Z", created_by: "staff", payment_method: "cash" };
  assert.equal(groupSaleLines([{ ...line, sale_id: "a" }, { ...line, sale_id: "b" }]).length, 2);
});
test("legacy two-minute grouping is preserved without inventing sale links", () => {
  const line = { created_at: "2026-11-08T06:00:00Z", created_by: "staff", payment_method: "cash" };
  assert.equal(groupSaleLines([line, { ...line, created_at: "2026-11-08T06:01:00Z" }]).length, 1);
});