export type PendingCheckout = { requestId: string; payload: string };

/** A submission guard is shared by manual, voice and keyboard checkout. */
export class CheckoutRequest {
  busy = false;
  pending: PendingCheckout | null = null;

  begin(payload: unknown, saved: PendingCheckout | null = null) {
    if (this.busy) throw new Error("Checkout is already being submitted.");
    const serialized = JSON.stringify(payload);
    const pending = this.pending ?? saved;
    if (pending && pending.payload !== serialized) {
      throw new Error("A previous checkout has an uncertain result. Retry the original checkout before changing its items or payment.");
    }
    this.pending = pending ?? { requestId: crypto.randomUUID(), payload: serialized };
    this.busy = true;
    return this.pending;
  }

  finish(confirmed: boolean) {
    this.busy = false;
    if (confirmed) this.pending = null;
  }
}