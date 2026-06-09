/** Stable INR number formatting — avoids SSR/client toLocaleString hydration mismatches */
export function formatInr(amount: number): string {
  const digits = Math.round(amount).toString();
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatRs(amount: number): string {
  return `Rs. ${formatInr(amount)}`;
}
