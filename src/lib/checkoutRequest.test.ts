import { test } from "node:test";
import { strict as assert } from "node:assert";
import { CheckoutRequest } from "./checkoutRequest";
import { customerAccount, receivedPayment } from "./customerAccounting";

test("double submission is blocked synchronously", () => {
  const request = new CheckoutRequest(); request.begin({ quantity: 1 });
  assert.throws(() => request.begin({ quantity: 1 }), /already being submitted/);
});
test("uncertain network response retains the identical request identifier", () => {
  const request = new CheckoutRequest(); const original = request.begin({ quantity: 1 });
  request.finish(false); assert.equal(request.begin({ quantity: 1 }).requestId, original.requestId);
});
test("different payload cannot replace an uncertain request", () => {
  const request = new CheckoutRequest(); request.begin({ quantity: 1 }); request.finish(false);
  assert.throws(() => request.begin({ quantity: 2 }), /uncertain result/);
});
test("fully paid sale has zero outstanding even while customer identification is pending", () => {
  const account = customerAccount([{ id: "sale", total_amount: 100 }], [{ sale_id: "sale", amount: 100, posted_version: 1, payment_status: "pending_customer" }]);
  assert.equal(account.outstanding, 0); assert.equal(account.paid, 100);
});
test("unmatched historical payments are preserved separately rather than silently settling a sale", () => {
  const account = customerAccount([{ id: "sale", total_amount: 100 }], [{ amount: 60, payment_status: "completed" }]);
  assert.equal(account.unmatchedPaid, 60); assert.equal(account.outstanding, 100);
});
test("unpaid or failed payment does not count as money received", () => {
  assert.equal(receivedPayment({ amount: 100, payment_status: "failed" }), 0);
  assert.equal(receivedPayment({ amount: 100, payment_status: "credit" }), 0);
});