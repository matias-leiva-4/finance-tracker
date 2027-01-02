/** The days and hours of this app are Chile's, like the server's, whatever the device says. */
const CHILE = "America/Santiago";

const monthFormatter = new Intl.DateTimeFormat("es-CL", {
  month: "long",
  timeZone: CHILE,
});

/** The month's name in es-CL, lowercase as Chilean Spanish writes it, e.g. "diciembre". */
export const monthName = (date: Date): string => monthFormatter.format(date);

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: CHILE,
});

/** The day as the API writes it, "2026-12-31". */
export function chileDay(date: Date): string {
  const parts = dayFormatter.formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: CHILE,
});

/** The day and the time as a date field writes them, "2026-12-31T15:05". */
export const chileClock = (date: Date): string =>
  `${chileDay(date)}T${timeFormatter.format(date)}`;

/** A day has no hour, so it is read and written in UTC, where no clock ever changes. */
const inUTC = (day: string) => new Date(`${day}T00:00:00Z`);

const weekdayFormatter = new Intl.DateTimeFormat("es-CL", {
  weekday: "long",
  timeZone: "UTC",
});
const longMonthFormatter = new Intl.DateTimeFormat("es-CL", {
  month: "long",
  timeZone: "UTC",
});

function dayBefore(day: string): string {
  const date = inUTC(day);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/**
 * "Hoy", "Ayer", "Lunes 28". In another month the weekday and the number could be of any, so it says the month
 * too, and the year when it is not this one.
 */
export function dayName(day: string, today: string): string {
  if (day === today) {
    return "Hoy";
  }
  if (day === dayBefore(today)) {
    return "Ayer";
  }
  const date = inUTC(day);
  const weekday = weekdayFormatter.format(date);
  const [year, month] = day.split("-");
  const [thisYear, thisMonth] = today.split("-");
  let name = `${weekday[0].toUpperCase()}${weekday.slice(1)} ${date.getUTCDate()}`;
  if (year !== thisYear || month !== thisMonth) {
    name += ` de ${longMonthFormatter.format(date)}`;
  }
  if (year !== thisYear) {
    name += ` de ${year}`;
  }
  return name;
}
