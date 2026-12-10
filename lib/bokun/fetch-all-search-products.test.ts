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

describe("fetchAllBokunSearchProducts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("pages until totalHits is reached and returns all products", async () => {
    const pageOne = Array.from({ length: 100 }, (_, i) =>
      product(String(i + 1)),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: pageOne,
          totalHits: 101,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [product("101")],
          totalHits: 101,
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchAllBokunSearchProducts()).resolves.toEqual({
      ok: true,
      products: [...pageOne, product("101")],
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstBody = JSON.parse(
      (fetchMock.mock.calls[0][1] as RequestInit).body as string,
    );
    expect(firstBody.pageSize).toBe(100);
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

    const body = JSON.parse(
      (fetchMock.mock.calls[0][1] as RequestInit).body as string,
    );
    expect(body.sortField).toBe("TITLE");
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

  it("dedupes products that appear on overlapping pages", async () => {
    const pageOne = Array.from({ length: 100 }, (_, i) =>
      product(String(i + 1)),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: pageOne,
          totalHits: 101,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          // Pagination drift: id 50 repeats; id 101 is new
          items: [product("50"), product("101")],
          totalHits: 101,
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchAllBokunSearchProducts();
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const ids = result.products.map((p) => String(p.id));
    expect(ids.filter((id) => id === "50")).toHaveLength(1);
    expect(ids).toContain("101");
    expect(result.products).toHaveLength(101);
  });

  it("warns when unique product count differs from Bokun totalHits", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const pageOne = Array.from({ length: 100 }, (_, i) =>
      product(String(i + 1)),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: pageOne,
          totalHits: 102,
        }),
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
    const warnArgs = warnSpy.mock.calls[0] ?? [];
    const warnPayload = warnArgs.find(
      (arg): arg is Record<string, number> =>
        typeof arg === "object" && arg !== null,
    );
    expect(warnPayload).toMatchObject({
      uniqueCount: 101,
      totalHits: 102,
      duplicatesDropped: 1,
    });

    warnSpy.mockRestore();
  });
});
