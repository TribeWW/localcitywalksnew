"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { matchDestinations } from "@/lib/search/match-destinations";
import { loadSearchIndexForVisit } from "@/lib/search/search-index-cache";
import { isEmptySearchQuery } from "@/lib/search/simplify-for-search";
import type {
  MatchedDestination,
  SearchDestinationRow,
  SearchIndexPayload,
} from "@/lib/search/types";
import { suggestionRowsFromSlugs } from "@/components/shared/nav-search/NavSearchRows";
import { destinationOptionId } from "@/components/shared/nav-search/destination-option-id";

const DESKTOP_QUERY = "(min-width: 1024px)";

export type TriggerKind = "explore" | "homeField" | "phoneIcon";
export type PanelMode = "loading" | "suggestions" | "results" | "empty" | "error";

type NavSearchContextValue = {
  hideBrowseAll: boolean;
  open: boolean;
  query: string;
  setQuery: (value: string) => void;
  activeIndex: number;
  setActiveIndex: (value: number) => void;
  mode: PanelMode;
  matched: MatchedDestination[];
  suggestionRows: SearchDestinationRow[];
  visibleRows: SearchDestinationRow[];
  liveMessage: string;
  listId: string;
  activeOptionId: string | undefined;
  panelAbove: boolean;
  exploreBtnRef: React.RefObject<HTMLButtonElement | null>;
  homeInputRef: React.RefObject<HTMLInputElement | null>;
  phoneBtnRef: React.RefObject<HTMLButtonElement | null>;
  phoneInputRef: React.RefObject<HTMLInputElement | null>;
  desktopPanelRef: React.RefObject<HTMLDivElement | null>;
  desktopAnchorRef: React.RefObject<HTMLDivElement | null>;
  openPanel: (kind: TriggerKind) => Promise<void>;
  closePanel: (opts?: {
    restoreFocus?: boolean;
    leaveHomeFocused?: boolean;
    /** Keep the typed query. Used when the hero field hands the same search to the navbar. */
    preserveQuery?: boolean;
  }) => void;
  chooseRow: (row: SearchDestinationRow) => void;
  onFieldKeyDown: (
    event: KeyboardEvent<HTMLInputElement>,
    kind: TriggerKind,
  ) => void;
  suppressHomeOpenUntilGesture: boolean;
  setSuppressHomeOpenUntilGesture: (value: boolean) => void;
  openCustomTour: () => void;
  customTourOpen: boolean;
  closeCustomTour: () => void;
  showSuccessToast: boolean;
  setShowSuccessToast: (value: boolean) => void;
  triggerKind: TriggerKind;
  /** True while the homepage hero field is on screen. The nav slot stays empty until it scrolls away. */
  heroSearchInView: boolean;
  setHeroSearchInView: (value: boolean) => void;
  /** Assigns the live field. Ignores null so a field unmount cannot clear the field that just mounted. */
  assignHomeInput: (node: HTMLInputElement | null) => void;
  assignDesktopAnchor: (node: HTMLDivElement | null) => void;
};

const NavSearchContext = createContext<NavSearchContextValue | null>(null);

export function useNavSearch(): NavSearchContextValue {
  const ctx = useContext(NavSearchContext);
  if (!ctx) {
    throw new Error("useNavSearch must be used within NavSearchProvider");
  }
  return ctx;
}

export function NavSearchProvider({
  hideBrowseAll = false,
  menuOpen = false,
  pathname,
  onOpenChange,
  children,
}: {
  hideBrowseAll?: boolean;
  menuOpen?: boolean;
  /** When set, a marketing-route change closes search without restoring focus. */
  pathname?: string;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const listId = useId();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [indexData, setIndexData] = useState<SearchIndexPayload | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [panelAbove, setPanelAbove] = useState(false);
  const [customTourOpen, setCustomTourOpen] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [suppressHomeOpenUntilGesture, setSuppressHomeOpenUntilGesture] =
    useState(false);
  const [triggerKind, setTriggerKind] = useState<TriggerKind>("explore");
  const [heroSearchInView, setHeroSearchInViewState] = useState(true);

  const exploreBtnRef = useRef<HTMLButtonElement>(null);
  const homeInputRef = useRef<HTMLInputElement>(null);
  const phoneBtnRef = useRef<HTMLButtonElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const desktopPanelRef = useRef<HTMLDivElement>(null);
  const desktopAnchorRef = useRef<HTMLDivElement>(null);
  const assignHomeInput = useCallback((node: HTMLInputElement | null) => {
    if (node) homeInputRef.current = node;
  }, []);
  const assignDesktopAnchor = useCallback((node: HTMLDivElement | null) => {
    if (node) desktopAnchorRef.current = node;
  }, []);
  const setHeroSearchInView = useCallback((value: boolean) => {
    setHeroSearchInViewState(value);
  }, []);
  const restoreTriggerRef = useRef<TriggerKind>("explore");
  /** Bumped on each open and every close so deferred open focus can be invalidated. */
  const openGenerationRef = useRef(0);
  const openRef = useRef(false);

  const allRows: SearchDestinationRow[] = indexData
    ? [...indexData.countries, ...indexData.cities]
    : [];

  const emptyQuery = isEmptySearchQuery(query);
  const matched: MatchedDestination[] =
    !emptyQuery && indexData ? matchDestinations(allRows, query) : [];

  const suggestionRows = useMemo(
    () =>
      indexData
        ? suggestionRowsFromSlugs(indexData.suggestionSlugs, indexData.cities)
        : [],
    [indexData],
  );

  let mode: PanelMode = "suggestions";
  if (loading && !indexData) mode = "loading";
  else if (loadError && !indexData) mode = "error";
  else if (!emptyQuery && matched.length === 0) mode = "empty";
  else if (!emptyQuery) mode = "results";
  else mode = "suggestions";

  const visibleRows: SearchDestinationRow[] =
    mode === "results"
      ? matched.map((m) => m.row)
      : mode === "suggestions"
        ? suggestionRows
        : [];

  const liveMessage =
    mode === "loading"
      ? "Loading destinations."
      : mode === "error"
        ? "Destinations could not be loaded."
        : mode === "empty"
          ? "No matches found"
          : mode === "results"
            ? `${matched.length} result${matched.length === 1 ? "" : "s"}`
            : `${suggestionRows.length} suggestion${suggestionRows.length === 1 ? "" : "s"}`;

  const setOpenSafe = useCallback(
    (next: boolean, opts?: { preserveQuery?: boolean }) => {
      openRef.current = next;
      setOpen(next);
      onOpenChange?.(next);
      if (!next) {
        openGenerationRef.current += 1;
        if (!opts?.preserveQuery) setQuery("");
        setActiveIndex(0);
      }
    },
    [onOpenChange],
  );

  const ensureIndex = useCallback(async () => {
    if (indexData) return;
    setLoading(true);
    setLoadError(false);
    const result = await loadSearchIndexForVisit();
    setLoading(false);
    if (result.success) {
      setIndexData(result.data);
      setLoadError(false);
    } else {
      setLoadError(true);
    }
  }, [indexData]);

  const openPanel = useCallback(
    async (kind: TriggerKind) => {
      if (menuOpen) return;
      const generation = ++openGenerationRef.current;
      setTriggerKind(kind);
      restoreTriggerRef.current = kind;
      setSuppressHomeOpenUntilGesture(false);
      setOpenSafe(true);
      await ensureIndex();
      if (openGenerationRef.current !== generation || !openRef.current) {
        return;
      }
      requestAnimationFrame(() => {
        if (openGenerationRef.current !== generation || !openRef.current) {
          return;
        }
        if (kind === "phoneIcon") phoneInputRef.current?.focus();
        else homeInputRef.current?.focus();
      });
    },
    [ensureIndex, menuOpen, setOpenSafe],
  );

  const closePanel = useCallback(
    (opts?: {
      restoreFocus?: boolean;
      leaveHomeFocused?: boolean;
      preserveQuery?: boolean;
    }) => {
      const kind = restoreTriggerRef.current;
      setOpenSafe(false, { preserveQuery: opts?.preserveQuery });
      if (opts?.restoreFocus === false) return;
      requestAnimationFrame(() => {
        if (
          opts?.leaveHomeFocused &&
          (kind === "homeField" || kind === "explore")
        ) {
          setSuppressHomeOpenUntilGesture(true);
          homeInputRef.current?.focus();
          return;
        }
        if (kind === "phoneIcon") phoneBtnRef.current?.focus();
        else if (kind === "homeField" || kind === "explore") {
          setSuppressHomeOpenUntilGesture(true);
          homeInputRef.current?.focus();
        }
      });
    },
    [setOpenSafe],
  );

  const chooseRow = useCallback(
    (row: SearchDestinationRow) => {
      setOpenSafe(false);
      setQuery("");
      router.push(row.href);
    },
    [router, setOpenSafe],
  );

  useEffect(() => {
    if (menuOpen && open) setOpenSafe(false);
  }, [menuOpen, open, setOpenSafe]);

  const heroSearchInViewRef = useRef(heroSearchInView);
  useEffect(() => {
    if (heroSearchInViewRef.current === heroSearchInView) return;
    heroSearchInViewRef.current = heroSearchInView;
    if (openRef.current && restoreTriggerRef.current === "homeField") {
      closePanel({ restoreFocus: false, preserveQuery: true });
    }
  }, [heroSearchInView, closePanel]);

  const pathnameRef = useRef(pathname);
  useEffect(() => {
    if (pathname == null) return;
    if (pathnameRef.current === pathname) return;
    pathnameRef.current = pathname;
    closePanel({ restoreFocus: false });
  }, [pathname, closePanel]);

  useEffect(() => {
    if (!open) return;
    const mql = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      if (mql.matches && restoreTriggerRef.current === "phoneIcon") {
        closePanel({ restoreFocus: true });
      }
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [open, closePanel]);

  useEffect(() => {
    if (!open || triggerKind !== "phoneIcon") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open, triggerKind]);

  useEffect(() => {
    if (!open || triggerKind === "phoneIcon") return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (desktopPanelRef.current?.contains(target)) return;
      if (desktopAnchorRef.current?.contains(target)) return;
      if (exploreBtnRef.current?.contains(target)) return;
      closePanel({ restoreFocus: false });
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open, closePanel, triggerKind]);

  useEffect(() => {
    if (!open || triggerKind === "phoneIcon") return;
    const update = () => {
      const anchor = desktopAnchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setPanelAbove(spaceBelow < 320 && spaceAbove > spaceBelow);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, mode, visibleRows.length, triggerKind]);

  useEffect(() => {
    setActiveIndex(0);
  }, [mode, query, suggestionRows.length, matched.length]);

  const onFieldKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    kind: TriggerKind,
  ) => {
    if (event.nativeEvent.isComposing) return;

    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        (event.key.length === 1 && !event.metaKey && !event.ctrlKey)
      ) {
        void openPanel(kind);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      const leaveFieldFocused = kind === "homeField" || kind === "explore";
      closePanel({
        leaveHomeFocused: leaveFieldFocused,
        restoreFocus: !leaveFieldFocused,
      });
      if (leaveFieldFocused) setSuppressHomeOpenUntilGesture(true);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (visibleRows.length === 0) return;
      setActiveIndex(Math.min(activeIndex + 1, visibleRows.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (visibleRows.length === 0) return;
      setActiveIndex(Math.max(activeIndex - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (mode === "loading" || mode === "error" || mode === "empty") return;
      const row = visibleRows[activeIndex];
      if (row) chooseRow(row);
    }
  };

  const openCustomTour = () => {
    restoreTriggerRef.current = triggerKind;
    setOpenSafe(false);
    setCustomTourOpen(true);
  };

  const closeCustomTour = () => {
    setCustomTourOpen(false);
    const kind = restoreTriggerRef.current;
    requestAnimationFrame(() => {
      if (kind === "phoneIcon") {
        phoneBtnRef.current?.focus();
        return;
      }
      setSuppressHomeOpenUntilGesture(true);
      homeInputRef.current?.focus();
    });
  };

  const activeOptionId =
    open && visibleRows[activeIndex]
      ? destinationOptionId(visibleRows[activeIndex])
      : undefined;

  const value: NavSearchContextValue = {
    hideBrowseAll,
    open,
    query,
    setQuery,
    activeIndex,
    setActiveIndex,
    mode,
    matched,
    suggestionRows,
    visibleRows,
    liveMessage,
    listId,
    activeOptionId,
    panelAbove,
    exploreBtnRef,
    homeInputRef,
    phoneBtnRef,
    phoneInputRef,
    desktopPanelRef,
    desktopAnchorRef,
    openPanel,
    closePanel,
    chooseRow,
    onFieldKeyDown,
    suppressHomeOpenUntilGesture,
    setSuppressHomeOpenUntilGesture,
    openCustomTour,
    customTourOpen,
    closeCustomTour,
    showSuccessToast,
    setShowSuccessToast,
    triggerKind,
    heroSearchInView,
    setHeroSearchInView,
    assignHomeInput,
    assignDesktopAnchor,
  };

  return (
    <NavSearchContext.Provider value={value}>
      {children}
    </NavSearchContext.Provider>
  );
}
