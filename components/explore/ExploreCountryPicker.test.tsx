import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ExploreCountryPicker from "./ExploreCountryPicker";

function mockMatchMedia(matchesMinMd: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(min-width: 768px)" ? matchesMinMd : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

const countries = [
  { countryCode: "PT", country: "Portugal" },
  { countryCode: "ES", country: "Spain" },
  { countryCode: "FR", country: "France" },
  { countryCode: "AT", country: "Austria" },
];

describe("ExploreCountryPicker", () => {
  beforeEach(() => {
    mockMatchMedia(true);
  });

  it("opens a desktop panel with instruction, A–Z options, and no summary until selected", async () => {
    const user = userEvent.setup();
    render(
      <ExploreCountryPicker
        countries={countries}
        selectedCountryCodes={[]}
        onToggleCountry={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^All countries/ }));

    expect(
      screen.getByText("Select one or more countries"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();

    const panel = screen.getByRole("group", { name: "Filter by country" });
    const optionLabels = within(panel)
      .getAllByRole("checkbox")
      .map((option) => option.getAttribute("aria-label"));
    expect(optionLabels).toEqual([
      "Country option Austria",
      "Country option France",
      "Country option Portugal",
      "Country option Spain",
    ]);
  });

  it("shows the selection summary only after a country is selected", async () => {
    const user = userEvent.setup();
    const onToggleCountry = vi.fn();
    const onClear = vi.fn();

    const { rerender } = render(
      <ExploreCountryPicker
        countries={countries}
        selectedCountryCodes={[]}
        onToggleCountry={onToggleCountry}
        onClear={onClear}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^All countries/ }));
    await user.click(
      screen.getByRole("checkbox", { name: "Country option Spain" }),
    );
    expect(onToggleCountry).toHaveBeenCalledWith("ES");

    rerender(
      <ExploreCountryPicker
        countries={countries}
        selectedCountryCodes={["ES"]}
        onToggleCountry={onToggleCountry}
        onClear={onClear}
      />,
    );

    expect(screen.getByText("1 country selected")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("shows the tour count action on the mobile overlay", async () => {
    mockMatchMedia(false);
    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.removeAttribute("open");
    });

    const user = userEvent.setup();
    render(
      <ExploreCountryPicker
        countries={countries}
        selectedCountryCodes={[]}
        resultCount={12}
        onToggleCountry={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^All countries/ }));

    const showTours = await screen.findByRole("button", {
      name: "Show 12 tours",
    });
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();

    await user.click(showTours);
    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Show 12 tours" }),
    ).not.toBeInTheDocument();
  });
});
