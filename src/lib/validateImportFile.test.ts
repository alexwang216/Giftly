import { describe, expect, it } from "vitest";
import { validateImportFile } from "./dataPortability";
import type { GiftlyExportFile } from "../types";

const validFile: GiftlyExportFile = {
  version: 1,
  exportedAt: "2026-07-01T00:00:00.000Z",
  data: {
    groups: [{ name: "Coffee", icon: "☕" }],
    cards: [
      {
        name: "Starbucks",
        initialAmount: 50,
        code: "1234",
        codeType: "barcode",
        type: "gift",
        groupIndex: 0,
      },
    ],
    transactions: [{ type: "use", amount: 5, date: new Date(), cardIndex: 0 }],
  },
};

describe("validateImportFile", () => {
  it("accepts a well-formed export file", () => {
    expect(validateImportFile(validFile)).toBe(true);
  });

  it("accepts empty arrays", () => {
    expect(
      validateImportFile({
        version: 1,
        exportedAt: "2026-07-01T00:00:00.000Z",
        data: { groups: [], cards: [], transactions: [] },
      }),
    ).toBe(true);
  });

  it.each([
    ["null", null],
    ["a string", "nope"],
    ["a number", 42],
    ["an array", []],
  ])("rejects %s", (_label, value) => {
    expect(validateImportFile(value)).toBe(false);
  });

  it("rejects an unsupported version", () => {
    expect(validateImportFile({ ...validFile, version: 2 })).toBe(false);
  });

  it("rejects a missing exportedAt", () => {
    expect(validateImportFile({ version: 1, data: validFile.data })).toBe(
      false,
    );
  });

  it("rejects a non-object data field", () => {
    expect(validateImportFile({ ...validFile, data: "oops" })).toBe(false);
  });

  it("rejects when a data array is missing", () => {
    expect(
      validateImportFile({
        ...validFile,
        data: { groups: [], cards: [] },
      }),
    ).toBe(false);
  });

  it("rejects when a data array is the wrong type", () => {
    expect(
      validateImportFile({
        ...validFile,
        data: { groups: {}, cards: [], transactions: [] },
      }),
    ).toBe(false);
  });
});
