import { beforeEach, describe, expect, it } from "vitest";
import { decryptCode, encryptCode } from "./crypto";

describe("crypto", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("round-trips plaintext through encrypt/decrypt", async () => {
    const plaintext = "1234-5678-9012-3456";
    const encrypted = await encryptCode(plaintext);

    expect(encrypted).not.toBe(plaintext);
    expect(encrypted).toContain(":");
    expect(await decryptCode(encrypted)).toBe(plaintext);
  });

  it("produces a different ciphertext each time (random IV)", async () => {
    const a = await encryptCode("same-value");
    const b = await encryptCode("same-value");

    expect(a).not.toBe(b);
    expect(await decryptCode(a)).toBe("same-value");
    expect(await decryptCode(b)).toBe("same-value");
  });

  it("handles unicode plaintext", async () => {
    const plaintext = "café ☕ 礼品卡";
    expect(await decryptCode(await encryptCode(plaintext))).toBe(plaintext);
  });

  it("returns the input unchanged when it is not in ivB64:ctB64 form", async () => {
    expect(await decryptCode("not-encrypted")).toBe("not-encrypted");
  });

  it("returns the input unchanged when the ciphertext cannot be decrypted", async () => {
    const garbage = "AAAAAAAAAAAAAAAA:AAAAAAAAAAAAAAAA";
    expect(await decryptCode(garbage)).toBe(garbage);
  });
});
