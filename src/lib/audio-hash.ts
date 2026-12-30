/**
 * Shared pure-JS text cleaner & deterministic audio clip ID generator.
 * Used identically by both the offline MP3 library builder and browser playback.
 */

export function cleanTextForSpeech(text: string, lang: "vi" | "en"): string {
  let cleaned = text
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/[\uFE0F\u200D]/g, "")
    .replace(/[•★✦☆→←↑↓]/g, " ");

  if (lang === "vi") {
    cleaned = cleaned.replace(/(\d+)\s*[–—-]\s*(\d+)/g, "$1 đến $2");
    cleaned = cleaned.replace(/\s*[—–]\s*/g, ", ");
  } else {
    cleaned = cleaned.replace(/\s*[—–]\s*/g, ", ");
  }

  return cleaned.replace(/\s+/g, " ").trim();
}

/**
 * Computes a collision-resistant 12-hex-char deterministic ID from (lang, cleanedText)
 * using dual 32-bit FNV-1a hashing (synchronous, 0 dependencies, works in browser & Node).
 */
export function computeStaticAudioId(
  lang: "vi" | "en",
  rawOrCleanedText: string
): string {
  const normalized = cleanTextForSpeech(rawOrCleanedText, lang).toLowerCase();
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;

  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }

  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0").slice(0, 4);
  return `${lang}_${hex1}${hex2}`;
}

export function resolveStaticAudioUrl(id: string): string {
  const cdnBase = (process.env.NEXT_PUBLIC_AUDIO_CDN_URL ?? "")
    .trim()
    .replace(/\/+$/, "");
  return `${cdnBase}/audio/${id}.mp3?v=3`;
}
