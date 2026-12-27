/**
 * Parses teacher-entered "pokokBahasan" text into distinct topic names
 * (supports newlines, semicolons, inline numbered items like "1. A, 2. B, 3. C",
 * and plain comma-separated topic lists).
 */
export function parsePokokBahasanList(
  rawPokokBahasan: string | undefined | null,
  fallbackTopics: string[] = [],
  maxTopics = 3
): string[] {
  const cleanPiece = (s: string) =>
    s
      .replace(/^\s*(?:\d{1,2}[.)]|[-•●▪])\s*/, '')
      .replace(/^dan\s+/i, '')
      .replace(/[,;.\s]+$/, '')
      .trim();

  const text = String(rawPokokBahasan || '').trim();
  let parsed: string[] = [];

  if (text) {
    // 1. First split on newlines or semicolons, OR inline numbered markers like ", 2. " / " 2. "
    const normalized = text
      .replace(/\r\n/g, '\n')
      .replace(
        /(?:[,;]|(?<!\b(?:bab|subbab|sub|pertemuan|kelas|semester|modul|bagian|no|nomor|hal|halaman|tp|cp|kd|kegiatan|lkpd|tahap))\s)\s*(?=\d{1,2}[.)]\s+\S)/gi,
        '\n'
      );
    const hasExplicitDelimiter = /\n|;/.test(normalized);
    const inlineSplit = normalized
      .split(/\n|;/)
      .map(cleanPiece)
      .filter((t) => (hasExplicitDelimiter ? t.length >= 1 : t.length >= 2));

    if (inlineSplit.length >= 2) {
      parsed = inlineSplit;
    } else {
      // 2. If still single block, split on commas when it looks like a short list of topics
      const commaParts = text
        .split(/,(?:\s*dan\s+)?|\s+serta\s+/i)
        .map(cleanPiece)
        .filter((t) => t.length >= 2);
      parsed = commaParts.length >= 2 && commaParts.every((p) => p.length <= 80)
        ? commaParts
        : [cleanPiece(text)].filter((t) => t.length >= 2);
    }
  }

  // Deduplicate case-insensitively while preserving order
  const seen = new Set<string>();
  const unique = parsed.filter((item) => {
    const key = item.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (unique.length > 0) {
    return unique.slice(0, maxTopics);
  }

  const uniqueFallback: string[] = [];
  for (const fb of fallbackTopics) {
    const clean = cleanPiece(String(fb || ''));
    const key = clean.toLowerCase();
    if (clean.length >= 3 && !seen.has(key)) {
      seen.add(key);
      uniqueFallback.push(clean);
    }
  }
  return uniqueFallback.slice(0, maxTopics);
}
