import { describe, expect, it } from "vitest";

import { isLocalAddress, normalizeAddress, swapScheme } from "./address";

describe("normalizeAddress", () => {
  it.each([
    ["http://localhost:45869", "http://localhost:45869"],
    [" https://nas.local:45869// ", "https://nas.local:45869"],
    ["192.168.1.20:45869", "http://192.168.1.20:45869"],
    ["https://example.com/hydrus/", "https://example.com/hydrus"],
    ["  ", ""],
  ])("turns %j into %j", (input, expected) => {
    expect(normalizeAddress(input)).toBe(expected);
  });
});

describe("swapScheme", () => {
  it("switches between http and https", () => {
    expect(swapScheme("http://localhost:45869")).toBe(
      "https://localhost:45869",
    );
    expect(swapScheme("https://localhost:45869/")).toBe(
      "http://localhost:45869",
    );
    expect(swapScheme("localhost:45869")).toBe("https://localhost:45869");
  });
});

describe("isLocalAddress", () => {
  it("only accepts this computer", () => {
    expect(isLocalAddress("http://localhost:45869")).toBe(true);
    expect(isLocalAddress("127.0.0.1:45869")).toBe(true);
    expect(isLocalAddress("http://192.168.1.20:45869")).toBe(false);
    expect(isLocalAddress("http://localhost.example.com")).toBe(false);
  });
});
