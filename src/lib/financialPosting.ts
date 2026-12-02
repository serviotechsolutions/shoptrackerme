import { supabase } from "@/integrations/supabase/client";
import { CheckoutRequest, type PendingCheckout } from "./checkoutRequest";

export type CheckoutPayload = {
  items: { product_id: string; quantity: number; unit_price: number }[];
  payment_method: string;
  customer_id?: string | null;
  customer_name?: string | null;
  new_customer_name?: string | null;
  pending_customer?: boolean;
  amount_received?: number | null;
  components?: { method: string; amount: number }[];
  discount?: { kind: string; value: number; id?: string; source?: string } | null;
};

export type CheckoutResult = {
  sale_id: string; payment_id: string; invoice_number: string;
  subtotal: number; discount: number; total: number; profit: number;
  customer_id: string | null; customer_name: string | null;
  payment_method: string; amount_received: number; change: number; created_at: string;
  items: { product_id: string; product_name: string; quantity: number; unit_price: number;
    total_amount: number; discount_amount: number; average_cost_at_sale: number }[];
};

const submissions = new Map<string, CheckoutRequest>();
export function notifyFinancialChange() {
  window.dispatchEvent(new Event("shoptracker:financial-change"));
}

export async function postCheckout(userId: string, payload: CheckoutPayload): Promise<CheckoutResult> {
  const submission = submissions.get(userId) ?? new CheckoutRequest();
  submissions.set(userId, submission);
  const key = `shoptracker:pending-checkout:${userId}`;
  let saved: PendingCheckout | null = null;
  const raw = sessionStorage.getItem(key);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed.requestId === "string" && typeof parsed.payload === "string") saved = parsed;
    } catch { /* An invalid local cache is not a completed checkout. */ }
  }
  const pending = submission.begin(payload, saved);
  let confirmed = false;
  try {
    sessionStorage.setItem(key, JSON.stringify(pending));
    const { data, error } = await supabase.rpc("post_checkout", {
      _request_id: pending.requestId, _payload: JSON.parse(pending.payload),
    });
    if (error) {
      // SQL rejection means the transaction rolled back; transport failures remain uncertain.
      confirmed = /^[0-9A-Z]{5}$/.test(error.code ?? "") && !error.code.startsWith("PGRST");
      throw error;
    }
    if (!data || typeof data !== "object" || !("sale_id" in data)) {
      throw new Error("Checkout response is incomplete. Retry this checkout to retrieve its saved result.");
    }
    confirmed = true;
    notifyFinancialChange();
    return data as unknown as CheckoutResult;
  } finally {
    submission.finish(confirmed);
    if (confirmed) sessionStorage.removeItem(key);
  }
}

export async function assignSaleCustomer(paymentId: string, customerId: string | null,
  newCustomer?: { name: string; phone?: string; email?: string }) {
  const { data, error } = await supabase.rpc("assign_payment_customer", {
    _payment_id: paymentId, _customer_id: customerId, _new_customer: newCustomer ?? null,
  });
  if (error) throw error;
  notifyFinancialChange();
  return data as { customer_id: string | null; customer_name: string | null };
}

export function pendingCheckoutPayload(userId: string): CheckoutPayload | null {
  try {
    const saved = sessionStorage.getItem(`shoptracker:pending-checkout:${userId}`);
    if (!saved) return null;
    const pending = JSON.parse(saved);
    return JSON.parse(pending.payload);
  } catch { return null; }
}