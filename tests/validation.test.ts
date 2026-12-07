import { describe, expect, it } from "vitest";
import { displayPlate, nameKey, parsePlate, validateName } from "../shared/validation";

describe("parsePlate", () => {
  it.each([
    ["GUH123", "GUH123"],
    ["guh123", "GUH123"],
    ["GUH-123", "GUH123"],
    ["guh 123", "GUH123"],
    ["  gUh - 0 0 7 ", "GUH007"],
  ])("accepts %j", (input, expected) => {
    expect(parsePlate(input)).toBe(expected);
  });

  it.each(["GUH12", "GUH1234", "GUHA12", "ABC123", "123", "", "GUH12A", "XGUH123", "GUH_123"])(
    "rejects %j",
    (input) => {
      expect(parsePlate(input)).toBeNull();
    },
  );

  it("displays with a space", () => {
    expect(displayPlate("GUH123")).toBe("GUH 123");
  });
});

describe("nameKey", () => {
  it("dedupes case and whitespace variants", () => {
    expect(nameKey("Liesel King")).toBe("liesel king");
    expect(nameKey("liesel  king")).toBe("liesel king");
    expect(nameKey("  LIESEL\tKing  ")).toBe("liesel king");
  });

  it("keeps different names distinct", () => {
    expect(nameKey("Liesel King")).not.toBe(nameKey("Liesel Kings"));
  });
});

describe("validateName", () => {
  it("rejects blank and overly long names", () => {
    expect(validateName("   ")).not.toBeNull();
    expect(validateName("x".repeat(41))).not.toBeNull();
  });

  it("accepts a 40-char name after collapsing whitespace", () => {
    expect(validateName("x".repeat(40))).toBeNull();
    expect(validateName(`  ${"x".repeat(20)}    ${"y".repeat(19)} `)).toBeNull();
  });
});
