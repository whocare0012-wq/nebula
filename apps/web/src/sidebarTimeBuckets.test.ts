import { describe, expect, it } from "vite-plus/test";
import { isCategoryProjectKey } from "./threadCategories";
import { isTimeBucketProjectKey, timeBucketFor, timeBucketProjectKey } from "./sidebarTimeBuckets";

describe("timeBucketFor", () => {
  const now = new Date(2026, 11, 8, 14, 30).getTime();
  const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).getTime();

  it("splits by local calendar day, not by 24-hour windows", () => {
    expect(timeBucketFor(at(8, 0), now)).toBe("today");
    expect(timeBucketFor(at(7, 23), now)).toBe("yesterday");
    expect(timeBucketFor(at(7, 0), now)).toBe("yesterday");
    expect(timeBucketFor(at(6, 23), now)).toBe("week");
    expect(timeBucketFor(at(2, 0), now)).toBe("week");
    expect(timeBucketFor(at(1, 23), now)).toBe("older");
  });
  it("keeps clock skew in today and unknown times in older", () => {
    expect(timeBucketFor(at(9), now)).toBe("today");
    expect(timeBucketFor(Number.NaN, now)).toBe("older");
  });
  it("marks bucket rows as virtual folders", () => {
    const key = timeBucketProjectKey("today");
    expect(isTimeBucketProjectKey(key)).toBe(true);
    expect(isCategoryProjectKey(key)).toBe(true);
    expect(isTimeBucketProjectKey("thread-category:dev")).toBe(false);
  });
});
