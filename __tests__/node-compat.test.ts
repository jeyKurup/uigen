// @vitest-environment node
//
// Run in a plain Node environment so `window` starts out undefined — exactly
// the condition the shim is meant to handle.  The default jsdom environment
// sets up a global `window`, which would permanently mask the deletion path.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ─── helpers ──────────────────────────────────────────────────────────────────

/** Run a fresh (uncached) copy of the shim so each test sees clean state. */
async function runShim() {
  vi.resetModules();
  await import("../node-compat.cjs");
}

/** Temporarily install a fake `window` on globalThis, then restore. */
function withFakeWindow(fn: () => Promise<void>) {
  return async () => {
    (globalThis as Record<string, unknown>).window = {};
    try {
      await fn();
    } finally {
      delete (globalThis as Record<string, unknown>).window;
    }
  };
}

// ─── tests ────────────────────────────────────────────────────────────────────

describe("node-compat shim", () => {
  beforeEach(() => {
    // Start each test with a clean module registry.
    vi.resetModules();
  });

  afterEach(() => {
    // Always clean up any globals we may have set.
    delete (globalThis as Record<string, unknown>).localStorage;
    delete (globalThis as Record<string, unknown>).sessionStorage;
    delete (globalThis as Record<string, unknown>).window;
  });

  // ── happy path: Node environment (no window) ─────────────────────────────

  describe("when window is not defined (Node environment)", () => {
    it("deletes globalThis.localStorage", async () => {
      (globalThis as Record<string, unknown>).localStorage = {
        getItem: vi.fn(),
      };

      await runShim();

      expect((globalThis as Record<string, unknown>).localStorage).toBeUndefined();
    });

    it("deletes globalThis.sessionStorage", async () => {
      (globalThis as Record<string, unknown>).sessionStorage = {
        setItem: vi.fn(),
      };

      await runShim();

      expect(
        (globalThis as Record<string, unknown>).sessionStorage
      ).toBeUndefined();
    });

    it("deletes both storage globals when both are present", async () => {
      (globalThis as Record<string, unknown>).localStorage = {
        getItem: vi.fn(),
      };
      (globalThis as Record<string, unknown>).sessionStorage = {
        setItem: vi.fn(),
      };

      await runShim();

      expect(
        (globalThis as Record<string, unknown>).localStorage
      ).toBeUndefined();
      expect(
        (globalThis as Record<string, unknown>).sessionStorage
      ).toBeUndefined();
    });
  });

  // ── happy path: browser-like environment (window defined) ─────────────────

  describe("when window is defined (browser-like environment)", () => {
    it(
      "preserves globalThis.localStorage",
      withFakeWindow(async () => {
        const mockStorage = { getItem: vi.fn() };
        (globalThis as Record<string, unknown>).localStorage = mockStorage;

        await runShim();

        expect((globalThis as Record<string, unknown>).localStorage).toBe(
          mockStorage
        );
      })
    );

    it(
      "preserves globalThis.sessionStorage",
      withFakeWindow(async () => {
        const mockStorage = { setItem: vi.fn() };
        (globalThis as Record<string, unknown>).sessionStorage = mockStorage;

        await runShim();

        expect((globalThis as Record<string, unknown>).sessionStorage).toBe(
          mockStorage
        );
      })
    );
  });

  // ── edge cases ────────────────────────────────────────────────────────────

  describe("edge cases", () => {
    it("does not throw when localStorage is already absent", async () => {
      // Don't set localStorage — shim should still run cleanly.
      await expect(runShim()).resolves.not.toThrow();
      expect(
        (globalThis as Record<string, unknown>).localStorage
      ).toBeUndefined();
    });

    it("does not throw when sessionStorage is already absent", async () => {
      await expect(runShim()).resolves.not.toThrow();
      expect(
        (globalThis as Record<string, unknown>).sessionStorage
      ).toBeUndefined();
    });

    it("is idempotent — safe to run twice", async () => {
      (globalThis as Record<string, unknown>).localStorage = {
        getItem: vi.fn(),
      };

      await runShim();
      // Second run: localStorage is already gone — must not throw.
      await runShim();

      expect(
        (globalThis as Record<string, unknown>).localStorage
      ).toBeUndefined();
    });

    it(
      "does not delete storage when window is explicitly set to an empty object",
      withFakeWindow(async () => {
        const mockStorage = { getItem: vi.fn() };
        (globalThis as Record<string, unknown>).localStorage = mockStorage;

        await runShim();

        // window is truthy ({}), so typeof window !== "undefined" → shim skips
        expect((globalThis as Record<string, unknown>).localStorage).toBe(
          mockStorage
        );
      })
    );

    it("does not affect unrelated globals", async () => {
      (globalThis as Record<string, unknown>).myCustomGlobal = "untouched";

      await runShim();

      expect((globalThis as Record<string, unknown>).myCustomGlobal).toBe(
        "untouched"
      );
      delete (globalThis as Record<string, unknown>).myCustomGlobal;
    });
  });
});
