// Keep timers, DOM IDs and save data separate from presentation.
const decimal = new Intl.NumberFormat("pt-BR", {
  useGrouping: true,
  maximumFractionDigits: 20,
});
export function numberBR(n: number) {
  if (Number.isInteger(n) && Math.abs(n) < 1000) return String(n);
  const s = decimal.format(n);
  return Math.abs(n) >= 1000 && Math.abs(n) < 10000 && !s.includes(".")
    ? s.replace(/(\d)(\d{3})(?=,|$)/, "$1.$2")
    : s;
}
