export type TextSegment = { text: string; style: "plain" | "script" | "pixel" };

/** `*word*` becomes the flowing script, `_word_` becomes the pixel font. */
export function parseMixedText(source: string): TextSegment[] {
  return source
    .split(/(\*[^*]+\*|_[^_]+_)/)
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith("*")) return { text: part.slice(1, -1), style: "script" };
      if (part.startsWith("_")) return { text: part.slice(1, -1), style: "pixel" };
      return { text: part, style: "plain" };
    });
}

export function plainText(source: string) {
  return parseMixedText(source)
    .map((segment) => segment.text)
    .join("");
}
