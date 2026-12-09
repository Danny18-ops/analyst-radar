import { describe, expect, it } from "vitest";
import { fitsExperience } from "@/lib/alerts";
import { buildJobWhere, effectiveExp } from "@/lib/jobs-query";

describe("experience filter", () => {
  it("uses the URL value first, then the profile default", () => {
    expect(effectiveExp({}, { includeStaffing: false, minEmployees: 0, maxYearsRequired: 3 })).toBe(3);
    expect(effectiveExp({ exp: "1" }, { includeStaffing: false, minEmployees: 0, maxYearsRequired: 3 })).toBe(1);
    expect(effectiveExp({ exp: "any" }, { includeStaffing: false, minEmployees: 0, maxYearsRequired: 3 })).toBeNull();
    expect(effectiveExp({}, { includeStaffing: false, minEmployees: 0, maxYearsRequired: null })).toBeNull();
  });

  it("hides senior and manager titles and jobs asking for too many years", () => {
    expect(fitsExperience({ experienceLevel: "Senior / Lead", minYears: null }, 3)).toBe(false);
    expect(fitsExperience({ experienceLevel: "Senior", minYears: 2 }, 3)).toBe(false);
    expect(fitsExperience({ experienceLevel: "Mid level", minYears: 5 }, 3)).toBe(false);
    expect(fitsExperience({ experienceLevel: "Mid level", minYears: 3 }, 3)).toBe(true);
    expect(fitsExperience({ experienceLevel: "Not specified", minYears: null }, 3)).toBe(true);
    expect(fitsExperience({ experienceLevel: "Senior / Lead", minYears: 8 }, null)).toBe(true);
  });

  it("adds no experience condition when showing all", () => {
    const all = JSON.stringify(buildJobWhere({ exp: "any" }, null));
    const capped = JSON.stringify(buildJobWhere({ exp: "2" }, null));
    expect(all).not.toContain("minYears");
    expect(capped).toContain('"lte":2');
  });
});
