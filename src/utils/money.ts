// Amounts in this prototype are display strings such as "$25,000" or "₹18,50,000".

export function parseAmount(value?: string | number | null): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  const match = String(value).replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : 0;
}

export function currencyOf(value?: string | null, fallback = '$'): string {
  const symbol = (value || '').trim().match(/^[^\d\s-]+/);
  return symbol ? symbol[0] : fallback;
}

export function formatMoney(amount: number, currency = '$'): string {
  const rounded = Math.round(amount * 100) / 100;
  return `${currency}${rounded.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}
