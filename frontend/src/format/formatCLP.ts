const clpFormatter = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});

/** Formats whole Chilean pesos, e.g. 13480 → "$13.480". */
export function formatCLP(amount: number): string {
  return clpFormatter.format(amount);
}
