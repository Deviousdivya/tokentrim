export function usd(n: number, compact = false): string {
  if (compact && Math.abs(n) >= 10_000) {
    return "$" + Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  }
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0,
  });
}

export function num(n: number): string {
  return n.toLocaleString("en-US");
}
