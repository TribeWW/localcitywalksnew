/**
 * fetch-all-search-products — unit tests for full-catalog Bokun search helper.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/bokun", () => ({
  createBokunUrl: vi.fn(() => "https://bokun.test/activity.json/search"),
  generateBokunHeaders: vi.fn(() => ({ "Content-Type": "application/json" })),
}));

import { fetchAllBokunSearchProducts } from "@/lib/bokun/fetch-all-search-products";

function product(id: string) {
  return {
    id,
    title: `Tour ${id}`,
    keyPhoto: { derived: [] },
  };
}

function parseBody(fetchMock: ReturnType<typeof vi.fn>, callIndex: number) {
  return JSON.parse(
    (fetchMock.mock.calls[callIndex]![1] as RequestInit).body as string,
  );
}

describe("fetchAllBokunSearchProducts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("one-shots the full catalog when totalHits fits in a single request", async () => {
    const all = Array.from({ length: 101 }, (_, i) => product(String(i + 1)));
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: all.slice(0, 100),
          totalHits: 101,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: all,
          totalHits: 101,
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchAllBokunSearchProducts()).resolves.toEqual({
      ok: true,
      products: all,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(parseBody(fetchMock, 0).pageSize).toBe(100);
    expect(parseBody(fetchMock, 1)).toMatchObject({
      page: 1,
      pageSize: 101,
      sortField: "TITLE",
    });
  });

  it("requests TITLE sort for stable full-catalog paging", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [product("1")],
        totalHits: 1,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchAllBokunSearchProducts();

    expect(parseBody(fetchMock, 0).sortField).toBe("TITLE");
  });

  it("skips null rows and still dedupes valid products", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [null, product("1"), undefined, product("1"), product("2")],
        totalHits: 5,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchAllBokunSearchProducts();
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.products.map((p) => String(p.id))).toEqual(["1", "2"]);
    const warnPayload = (warnSpy.mock.calls[0] ?? []).find(
      (arg): arg is Record<string, number> =>
        typeof arg === "object" && arg !== null,
    );
    expect(warnPayload).toMatchObject({
      uniqueCount: 2,
      totalHits: 5,
      duplicatesDropped: 1,
      nullishDropped: 2,
    });
    warnSpy.mockRestore();
  });

  it("recovers missing products via a second sort pass when one-shot under-delivers", async () => {
    const titlePage = Array.from({ length: 100 }, (_, i) =>
      product(String(i + 1)),
    );
    // One-shot capped at 100 (API pageSize limit simulation) — missing 101
    const oneShotCapped = titlePage;
    // Second-sort pass surfaces the missing id (and may repeat others)
    const recoveryPage = [product("50"), product("101")];

    const fetchMock = vi
      .fn()
      // probe
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: titlePage, totalHits: 101 }),
      })
      // one-shot under-delivers
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: oneShotCapped, totalHits: 101 }),
      })
      // recovery pass page 1
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: titlePage, totalHits: 101 }),
      })
      // recovery pass page 2
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: recoveryPage, totalHits: 101 }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchAllBokunSearchProducts();
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const ids = result.products.map((p) => String(p.id));
    expect(ids).toContain("101");
    expect(ids.filter((id) => id === "50")).toHaveLength(1);
    expect(result.products).toHaveLength(101);

    const recoveryBodies = fetchMock.mock.calls
      .slice(2)
      .map((_, i) => parseBody(fetchMock, i + 2));
    expect(recoveryBodies.every((b) => b.sortField === "BEST_SELLING_GLOBAL")).toBe(
      true,
    );
  });

  it("stops recovery after consecutive pages that add no new unique products", async () => {
    const pageOne = Array.from({ length: 100 }, (_, i) =>
      product(String(i + 1)),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: pageOne, totalHits: 250 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        // API caps pageSize — unique stays at 100
        json: async () => ({ items: pageOne, totalHits: 250 }),
      })
      // Recovery pages keep returning the same full page of duplicates
      .mockResolvedValue({
        ok: true,
        json: async () => ({ items: pageOne, totalHits: 250 }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchAllBokunSearchProducts();
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.products).toHaveLength(100);
    // probe + one-shot + at most a few stagnant recovery pages (not hundreds)
    expect(fetchMock.mock.calls.length).toBeLessThan(8);
  });

  it("warns when unique product count still differs from Bokun totalHits", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const pageOne = Array.from({ length: 100 }, (_, i) =>
      product(String(i + 1)),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: pageOne, totalHits: 102 }),
      })
      // one-shot still missing one unique after dedupe
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [...pageOne, product("50")],
          totalHits: 102,
        }),
      })
      // recovery pass also fails to find 102
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: pageOne, totalHits: 102 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [product("50"), product("101")],
          totalHits: 102,
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchAllBokunSearchProducts();
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.products).toHaveLength(101);
    expect(warnSpy).toHaveBeenCalled();
    const warnPayload = (warnSpy.mock.calls[0] ?? []).find(
      (arg): arg is Record<string, number> =>
        typeof arg === "object" && arg !== null,
    );
    expect(warnPayload).toMatchObject({
      uniqueCount: 101,
      totalHits: 102,
    });

    warnSpy.mockRestore();
  });
});
