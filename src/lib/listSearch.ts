/** Lower case without accents, so "Kafé" finds "kafe". */
function fold(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** True when every word of the query appears somewhere in the given fields. */
export function matchesQuery(query: string, ...fields: (string | undefined)[]) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fold(fields.filter(Boolean).join(" "));
  return words.every((word) => haystack.includes(word));
}
