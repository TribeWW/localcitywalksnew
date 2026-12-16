/**
 * Search string simplification for nav destination matching (spec 0003 AC-7, AC-10, AC-15).
 *
 * Plain mode folds umlauts to the base letter (ö → o).
 * Expanded mode folds umlauts to letter plus e (ö → oe).
 * Both modes fold ß → ss, strip other accents, turn punctuation into spaces,
 * drop zero width characters, and lowercase.
 */

const UMLAUT_TO_PLAIN: Record<string, string> = {
  ä: "a",
  Ä: "a",
  ö: "o",
  Ö: "o",
  ü: "u",
  Ü: "u",
};

const UMLAUT_TO_EXPANDED: Record<string, string> = {
  ä: "ae",
  Ä: "ae",
  ö: "oe",
  Ö: "oe",
  ü: "ue",
  Ü: "ue",
};

/** Letters that stay whole under NFD; fold to plain Latin (includes ß → ss). */
const LATIN_FOLDS: Record<string, string> = {
  ø: "o",
  Ø: "o",
  ł: "l",
  Ł: "l",
  æ: "ae",
  Æ: "ae",
  œ: "oe",
  Œ: "oe",
  ß: "ss",
  ẞ: "ss",
  ð: "d",
  Ð: "d",
  þ: "th",
  Þ: "th",
  đ: "d",
  Đ: "d",
};

const HIDDEN_CHARS = /[\u200B-\u200D\uFEFF]/g;

export type SimplifyMode = "plain" | "expanded";

export type SimplifyMapping = {
  /** Simplified lowercase string used for compare. */
  text: string;
  /**
   * For each simplified character index, the [start, end) range in the original
   * display string that produced it. Used to map bold spans back (AC-10).
   */
  origRanges: Array<{ start: number; end: number }>;
};

function foldUmlaut(ch: string, mode: SimplifyMode): string | null {
  if (mode === "plain") return UMLAUT_TO_PLAIN[ch] ?? null;
  return UMLAUT_TO_EXPANDED[ch] ?? null;
}

/**
 * Simplifies `input` for search compare. When `withMapping` is true, also
 * returns per simplified character ranges into the original string (plain mode
 * only is used for bold mapping).
 */
export function simplifyForSearch(
  input: string,
  mode: SimplifyMode,
  withMapping = false,
): SimplifyMapping {
  const cleaned = input.replace(HIDDEN_CHARS, "");
  let text = "";
  const origRanges: Array<{ start: number; end: number }> = [];

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const umlaut = foldUmlaut(ch, mode);
    let piece: string;

    if (umlaut !== null) {
      piece = umlaut;
    } else if (LATIN_FOLDS[ch]) {
      piece = LATIN_FOLDS[ch];
    } else {
      // NFD strip combining marks for remaining accented letters.
      piece = ch
        .normalize("NFD")
        .replace(/\p{Mark}/gu, "")
        .toLowerCase();
      if (piece.length === 0) continue;
    }

    piece = piece.toLowerCase();

    // Punctuation and other non letter / digit → single space (collapse later).
    if (!/^[\p{L}\p{N}]+$/u.test(piece)) {
      if (text.length > 0 && !text.endsWith(" ")) {
        text += " ";
        if (withMapping) origRanges.push({ start: i, end: i + 1 });
      }
      continue;
    }

    for (let p = 0; p < piece.length; p++) {
      text += piece[p];
      if (withMapping) origRanges.push({ start: i, end: i + 1 });
    }
  }

  // Trim and collapse spaces in the simplified text, keeping mapping in sync.
  const collapsed: string[] = [];
  const collapsedRanges: Array<{ start: number; end: number }> = [];
  let pendingSpace = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === " ") {
      if (collapsed.length > 0) pendingSpace = true;
      continue;
    }
    if (pendingSpace) {
      collapsed.push(" ");
      if (withMapping) {
        const prev = collapsedRanges[collapsedRanges.length - 1];
        const next = origRanges[i];
        collapsedRanges.push({
          start: prev?.end ?? next.start,
          end: next.start,
        });
      }
      pendingSpace = false;
    }
    collapsed.push(c);
    if (withMapping) collapsedRanges.push(origRanges[i]);
  }

  return {
    text: collapsed.join(""),
    origRanges: withMapping ? collapsedRanges : [],
  };
}

/** True when the simplified query is empty (AC-15 → show suggestions). */
export function isEmptySearchQuery(raw: string): boolean {
  return simplifyForSearch(raw, "plain").text.length === 0;
}
