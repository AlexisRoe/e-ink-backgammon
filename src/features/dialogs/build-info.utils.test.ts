import { formatBuildTime, isSha } from "./build-info.utils";

describe("build info", () => {
  it("keeps an unparsable build time as is", () => {
    expect(formatBuildTime("not a date")).toBe("not a date");
    expect(formatBuildTime("2026-01-02T03:04:05Z")).not.toBe("2026-01-02T03:04:05Z");
  });

  it("recognises short and full git SHAs only", () => {
    expect(isSha("abc1234")).toBe(true);
    expect(isSha("unknown")).toBe(false);
  });
});
