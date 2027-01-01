import { describe, expect, it } from "vitest";
import { chileClock, chileDay, dayName, monthName } from "./chileTime";

describe("the day in Chile", () => {
  // On these dates Chile is 3 hours behind UTC in summer and 4 in winter, whatever the device says.
  it.each([
    ["2026-12-31T02:59:00Z", "2026-12-30"],
    ["2026-12-31T03:00:00Z", "2026-12-31"],
    ["2026-07-15T03:59:00Z", "2026-07-14"],
    ["2026-07-15T04:00:00Z", "2026-07-15"],
  ])("at %s is %s", (moment, day) => {
    expect(chileDay(new Date(moment))).toBe(day);
  });

  it("is written for a date and time field, midnight included", () => {
    expect(chileClock(new Date("2026-12-31T18:05:30Z"))).toBe(
      "2026-12-31T15:05",
    );
    expect(chileClock(new Date("2026-07-15T04:00:00Z"))).toBe(
      "2026-07-15T00:00",
    );
  });

  it("names the month Chile is in", () => {
    expect(monthName(new Date("2027-01-01T02:59:00Z"))).toBe("diciembre");
    expect(monthName(new Date("2027-01-01T03:00:00Z"))).toBe("enero");
  });
});

describe("the name of a day", () => {
  it.each([
    ["2026-12-31", "2026-12-31", "Hoy"],
    ["2026-12-30", "2026-12-31", "Ayer"],
    ["2026-12-28", "2026-12-31", "Lunes 28"],
    // Another month: "Lunes 30" alone could be any.
    ["2026-11-30", "2026-12-31", "Lunes 30 de noviembre"],
    ["2025-12-31", "2026-12-31", "Miércoles 31 de diciembre de 2025"],
    // Around New Year.
    ["2026-12-31", "2027-01-01", "Ayer"],
    ["2026-12-30", "2027-01-01", "Miércoles 30 de diciembre de 2026"],
    // The API accepts future dates.
    ["2027-01-02", "2026-12-31", "Sábado 2 de enero de 2027"],
    // The night the clocks change.
    ["2026-09-05", "2026-09-06", "Ayer"],
  ])("%s seen on %s is %s", (day, today, name) => {
    expect(dayName(day, today)).toBe(name);
  });
});
