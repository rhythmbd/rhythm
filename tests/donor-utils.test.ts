import { describe, expect, it } from "vitest";
import { isAllowedAdminEmail } from "../src/lib/admin-access";
import { bangladeshDialDigits, fourMonthCutoff, normalizeSearchDigits, pageRange } from "../src/lib/donor-utils";

describe("admin access", () => {
  it("accepts only the two authorized admin identities, case-insensitively", () => {
    expect(isAllowedAdminEmail("rhythm.donorcaredpt@gmail.com")).toBe(true);
    expect(isAllowedAdminEmail(" JISAN.AHMED.OFFICIAL.2002@GMAIL.COM ")).toBe(true);
    expect(isAllowedAdminEmail("another@example.com")).toBe(false);
    expect(isAllowedAdminEmail(null)).toBe(false);
    expect(isAllowedAdminEmail()).toBe(false);
  });
});

describe("phone helpers", () => {
  it("keeps digit-only search terms", () => {
    expect(normalizeSearchDigits("+880 1712-345678")).toBe("8801712345678");
  });

  it("formats Bangladesh phone links without changing the displayed source value", () => {
    expect(bangladeshDialDigits("01712-345678")).toBe("8801712345678");
    expect(bangladeshDialDigits("+8801712345678")).toBe("8801712345678");
    expect(bangladeshDialDigits("1712345678")).toBe("8801712345678");
    expect(bangladeshDialDigits("+1 (212) 555-0100")).toBe("12125550100");
  });
});

describe("date and pagination helpers", () => {
  it("clamps month subtraction to the last valid day", () => {
    expect(fourMonthCutoff("2024-03-31")).toBe("2023-11-30");
    expect(fourMonthCutoff("2024-06-30")).toBe("2024-02-29");
  });

  it("rejects invalid calendar dates", () => {
    expect(() => fourMonthCutoff("2025-02-30")).toThrow("Invalid calendar date");
  });

  it("uses zero-based inclusive ranges for fixed-size pages", () => {
    expect(pageRange(1, 10)).toEqual({ from: 0, to: 9 });
    expect(pageRange(3, 10)).toEqual({ from: 20, to: 29 });
    expect(pageRange(0, 10)).toEqual({ from: 0, to: 9 });
  });
});
