import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../shared/WaveEmoji", () => ({
  WaveEmoji: () => null,
}));

vi.mock("gsap", () => ({
  default: { registerPlugin: vi.fn() },
}));

vi.mock("@gsap/react", () => ({
  useGSAP: vi.fn(),
}));

import { GuideGreetings } from "./GuideGreetings";

type MotionListener = (event: MediaQueryListEvent) => void;

function installMotionQuery(matches: boolean) {
  let listener: MotionListener | undefined;
  const query = {
    matches,
    media: "(prefers-reduced-motion: reduce)",
    addEventListener: vi.fn((type: string, callback: MotionListener) => {
      if (type === "change") listener = callback;
    }),
    removeEventListener: vi.fn((type: string, callback: MotionListener) => {
      if (type === "change" && listener === callback) listener = undefined;
    }),
    emit(next: boolean) {
      query.matches = next;
      listener?.({ matches: next } as MediaQueryListEvent);
    },
  };

  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => query),
  );

  return query;
}

describe("GuideGreetings rotation", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("rotates while reduced motion is off and nothing pauses it", () => {
    installMotionQuery(false);
    vi.useFakeTimers();

    render(<GuideGreetings />);

    expect(screen.getByText(/I'm Anna/)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText(/I'm Luis/)).toBeInTheDocument();
  });

  it("stops the interval when reduced motion turns on, and resumes when it turns off", () => {
    const motion = installMotionQuery(false);
    vi.useFakeTimers();

    render(<GuideGreetings />);

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText(/I'm Luis/)).toBeInTheDocument();

    act(() => {
      motion.emit(true);
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getByText(/I'm Luis/)).toBeInTheDocument();

    act(() => {
      motion.emit(false);
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText(/I'm Inês/)).toBeInTheDocument();
  });

  it("does not rotate when reduced motion is already on", () => {
    installMotionQuery(true);
    vi.useFakeTimers();

    render(<GuideGreetings />);

    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getByText(/I'm Anna/)).toBeInTheDocument();
  });

  it("removes the reduced-motion listener on cleanup", () => {
    const motion = installMotionQuery(false);
    vi.useFakeTimers();

    const view = render(<GuideGreetings />);
    view.unmount();

    expect(motion.removeEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function),
    );
  });
});
