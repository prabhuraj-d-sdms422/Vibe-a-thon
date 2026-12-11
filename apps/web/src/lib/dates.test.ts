import { describe, expect, it } from "vitest";
import { addDays, dayChipLabel, durationLabel, longDateLabel, minutesOf } from "@/lib/dates";

describe("calendar helpers", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });

  it("labels today and tomorrow, then weekdays", () => {
    expect(dayChipLabel("2026-12-11", "2026-12-11")).toEqual({ top: "Today", bottom: "11 Dec" });
    expect(dayChipLabel("2026-12-12", "2026-12-11").top).toBe("Tomorrow");
    expect(dayChipLabel("2026-12-13", "2026-12-11").top).toBe("Sun");
    expect(dayChipLabel("2026-12-11", "2026-12-11", "hi").top).toBe("आज");
  });

  it("writes long dates without shifting the day", () => {
    expect(longDateLabel("2026-12-11")).toBe("Friday 11 December");
  });

  it("converts times and durations", () => {
    expect(minutesOf("19:30")).toBe(1170);
    expect(durationLabel(45)).toBe("45 min");
    expect(durationLabel(60)).toBe("1 h");
    expect(durationLabel(65)).toBe("1 h 05 min");
    expect(durationLabel(65, "hi")).toBe("1 घंटे 05 मिनट");
  });
});
