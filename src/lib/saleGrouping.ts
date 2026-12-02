type SaleLine = { sale_id?: string | null; created_at: string; created_by: string; payment_method: string };
export function groupSaleLines<T extends SaleLine>(lines: T[]): T[][] {
  const linked = new Map<string, T[]>();
  const legacy: T[][] = [];
  let current: T[] = [];
  for (const line of [...lines].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    if (line.sale_id) {
      const group = linked.get(line.sale_id) ?? [];
      group.push(line); linked.set(line.sale_id, group);
      continue;
    }
    const previous = current[current.length - 1];
    if (previous && (line.created_by !== previous.created_by || line.payment_method !== previous.payment_method ||
      Math.abs(new Date(line.created_at).getTime() - new Date(previous.created_at).getTime()) >= 120000)) {
      legacy.push(current); current = [];
    }
    current.push(line);
  }
  if (current.length) legacy.push(current);
  return [...linked.values(), ...legacy].sort((a, b) => b[0].created_at.localeCompare(a[0].created_at));
}