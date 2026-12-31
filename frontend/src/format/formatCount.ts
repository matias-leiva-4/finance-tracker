const countFormatter = new Intl.NumberFormat("es-CL");

/** "1 gasto", "1.204 gastos". */
export const formatCount = (count: number): string =>
  `${countFormatter.format(count)} ${count === 1 ? "gasto" : "gastos"}`;
