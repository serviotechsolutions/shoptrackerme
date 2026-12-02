export type AccountSale = { id: string; total_amount: number; customer_id?: string | null };
export type AccountPayment = {
  sale_id?: string | null; amount: number; payment_status: string; posted_version?: number | null;
};

export function receivedPayment(payment: AccountPayment): number {
  // pending_customer on a posted sale means identification pending, not unpaid tender.
  return payment.payment_status === "completed" || payment.posted_version === 1
    ? Number(payment.amount || 0) : 0;
}

export function customerAccount(sales: AccountSale[], payments: AccountPayment[]) {
  const purchases = sales.reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0);
  const saleIds = new Set(sales.map(sale => sale.id));
  const linkedPaid = payments.filter(payment => payment.sale_id && saleIds.has(payment.sale_id))
    .reduce((sum, payment) => sum + receivedPayment(payment), 0);
  const unmatchedPaid = payments.filter(payment => !payment.sale_id || !saleIds.has(payment.sale_id))
    .reduce((sum, payment) => sum + receivedPayment(payment), 0);
  return { purchases, paid: linkedPaid, unmatchedPaid, outstanding: Math.max(0, purchases - linkedPaid) };
}