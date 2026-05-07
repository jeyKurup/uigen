import { describe, it, expect, vi, beforeEach } from "vitest";
import path from "path";

// Prevent node-compat.cjs from running its side-effect on import.
// vi.mock is hoisted before static imports, so next.config loads cleanly.
vi.mock("../node-compat.cjs", () => ({}));

describe("next.config", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let nextConfig: Record<string, any>;

  beforeEach(async () => {
    vi.resetModules();
    const mod = await import("../next.config");
    nextConfig = mod.default;
  });

  describe("happy path", () => {
    it("exports a non-null object", () => {
      expect(nextConfig).toBeDefined();
      expect(typeof nextConfig).toBe("object");
      expect(nextConfig).not.toBeNull();
    });

    it("disables dev indicators", () => {
      expect(nextConfig.devIndicators).toBe(false);
    });

    it("sets turbopack.root to process.cwd()", () => {
      expect(nextConfig.turbopack).toEqual({ root: process.cwd() });
    });

    it("turbopack.root is an absolute path", () => {
      const root = nextConfig.turbopack?.root as string;
      expect(path.isAbsolute(root)).toBe(true);
    });
  });

  describe("config shape", () => {
    it("only contains the expected top-level keys", () => {
      const keys = Object.keys(nextConfig).sort();
      expect(keys).toEqual(["devIndicators", "turbopack"]);
    });

    it("turbopack only contains the root key", () => {
      const turbopackKeys = Object.keys(nextConfig.turbopack).sort();
      expect(turbopackKeys).toEqual(["root"]);
    });

    it("turbopack.root is a non-empty string", () => {
      expect(typeof nextConfig.turbopack.root).toBe("string");
      expect(nextConfig.turbopack.root.length).toBeGreaterThan(0);
    });
  });

  describe("edge cases", () => {
    it("turbopack.root matches the value of process.cwd() at import time", async () => {
      const expectedCwd = process.cwd();
      vi.resetModules();
      const mod = await import("../next.config");
      expect(mod.default.turbopack.root).toBe(expectedCwd);
    });

    it("config is a plain object, not an array or function", () => {
      expect(Array.isArray(nextConfig)).toBe(false);
      expect(typeof nextConfig).not.toBe("function");
    });
  });
});
