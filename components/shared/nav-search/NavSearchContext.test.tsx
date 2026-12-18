import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/lib/search/search-index-cache", () => ({
  loadSearchIndexForVisit: vi.fn(async () => ({
    success: true,
    data: { cities: [], countries: [], suggestionSlugs: [] },
  })),
}));

import {
  NavSearchProvider,
  useNavSearch,
} from "@/components/shared/nav-search/NavSearchContext";

function Harness() {
  const search = useNavSearch();
  return (
    <div>
      <input aria-label="Query" readOnly value={search.query} />
      <span>{search.open ? "panel-open" : "panel-closed"}</span>
      <button type="button" onClick={() => void search.openPanel("homeField")}>
        Open
      </button>
      <button type="button" onClick={() => search.setQuery("Lisbon")}>
        Type
      </button>
      <button type="button" onClick={() => search.setHeroSearchInView(false)}>
        Leave hero
      </button>
      <button
        type="button"
        onClick={() => search.closePanel({ restoreFocus: false })}
      >
        Dismiss
      </button>
      <button
        type="button"
        onClick={() =>
          search.chooseRow({
            kind: "country",
            name: "Portugal",
            countryCode: "PT",
            cityCount: 1,
            href: "/explore?country=PT",
          })
        }
      >
        Choose
      </button>
    </div>
  );
}

describe("NavSearch query handover", () => {
  beforeEach(() => {
    push.mockReset();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  });

  it("keeps the query when the open hero search leaves the screen", async () => {
    const user = userEvent.setup();
    render(
      <NavSearchProvider>
        <Harness />
      </NavSearchProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByText("panel-open");
    await user.click(screen.getByRole("button", { name: "Type" }));
    await user.click(screen.getByRole("button", { name: "Leave hero" }));

    expect(screen.getByLabelText("Query")).toHaveValue("Lisbon");
    expect(screen.getByText("panel-closed")).toBeInTheDocument();
  });

  it("clears the query on dismiss and on a chosen destination", async () => {
    const user = userEvent.setup();
    render(
      <NavSearchProvider>
        <Harness />
      </NavSearchProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByText("panel-open");
    await user.click(screen.getByRole("button", { name: "Type" }));
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.getByLabelText("Query")).toHaveValue("");

    await user.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByText("panel-open");
    await user.click(screen.getByRole("button", { name: "Type" }));
    await user.click(screen.getByRole("button", { name: "Choose" }));
    expect(screen.getByLabelText("Query")).toHaveValue("");
    expect(push).toHaveBeenCalledWith("/explore?country=PT");
  });
});
