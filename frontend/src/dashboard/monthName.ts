const monthFormatter = new Intl.DateTimeFormat("es-CL", { month: "long" });

/** The month's name in es-CL, lowercase as Chilean Spanish writes it, e.g. "diciembre". */
export function monthName(date: Date): string {
  return monthFormatter.format(date);
}
