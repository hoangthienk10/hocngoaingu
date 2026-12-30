import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 15;

// In-memory LRU cache + in-flight deduplication for blazing-fast repeated calls
const AUDIO_CACHE = new Map<string, Buffer>();
const INFLIGHT_SYNTH = new Map<string, Promise<Buffer | null>>();
const MAX_CACHE_ENTRIES = 320;

const IMMUTABLE_CACHE_HEADER =
  "public, max-age=31536000, s-maxage=31536000, immutable";

function sanitizeTtsText(raw: string, lang: "vi" | "en"): string {
  let cleaned = raw
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/[\uFE0F\u200D]/g, "")
    .replace(/[•★✦☆→←↑↓]/g, " ");

  if (lang === "vi") {
    cleaned = cleaned.replace(/(\d+)\s*[–—-]\s*(\d+)/g, "$1 đến $2");
  }
  return cleaned.replace(/\s*[—–]\s*/g, ", ").replace(/\s+/g, " ").trim();
}

/**
 * Valid MPEG2 Layer III 24kHz 64kbps mono silent frame (192 bytes = 24ms each).
 * Losslessly inserts natural breathing pauses between sentences without re-encoding.
 */
function makeSilenceMp3(durationMs: number): Buffer {
  const frameSize = 192;
  const frameCount = Math.max(1, Math.round(durationMs / 24));
  const frame = Buffer.alloc(frameSize, 0);
  frame[0] = 0xff;
  frame[1] = 0xf3;
  frame[2] = 0x84;
  frame[3] = 0xc4;
  return Buffer.concat(Array.from({ length: frameCount }, () => frame));
}

const SILENCE_420MS = makeSilenceMp3(420);

function splitIntoChunks(text: string, maxLen = 175): string[] {
  const sentences = text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const s of sentences) {
    if (s.length <= maxLen) {
      chunks.push(s);
    } else {
      const subParts = s
        .split(/(?<=[,;:])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);
      let acc = "";
      for (const p of subParts) {
        if ((acc + " " + p).trim().length <= maxLen) {
          acc = (acc + " " + p).trim();
        } else {
          if (acc) chunks.push(acc);
          acc = p;
        }
      }
      if (acc) chunks.push(acc);
    }
  }
  return chunks.slice(0, 6);
}

async function fetchGoogleStudioChunk(
  lang: "vi" | "en",
  text: string
): Promise<Buffer | null> {
  const tl = lang === "vi" ? "vi" : "en-US";
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7_000);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
    });
    if (!resp.ok) return null;
    const buf = Buffer.from(await resp.arrayBuffer());
    return buf.length >= 200 ? buf : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function synthesizeStudioMp3(
  lang: "vi" | "en",
  text: string
): Promise<Buffer | null> {
  const chunks = splitIntoChunks(text);
  if (chunks.length === 0) return null;
  const buffers = await Promise.all(
    chunks.map((chunk) => fetchGoogleStudioChunk(lang, chunk))
  );
  if (buffers.some((b) => !b)) return null;

  const joined: Buffer[] = [];
  for (let i = 0; i < buffers.length; i++) {
    joined.push(buffers[i]!);
    if (i + 1 < buffers.length) joined.push(SILENCE_420MS);
  }
  return Buffer.concat(joined);
}

function setCache(key: string, data: Buffer) {
  if (AUDIO_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = AUDIO_CACHE.keys().next().value;
    if (oldestKey) AUDIO_CACHE.delete(oldestKey);
  }
  AUDIO_CACHE.set(key, data);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const langParam: "vi" | "en" =
      searchParams.get("lang") === "en" ? "en" : "vi";
    const rawText = (searchParams.get("text") ?? "").trim();

    const text = sanitizeTtsText(rawText, langParam).slice(0, 320);
    if (!text) {
      return NextResponse.json(
        { ok: false, error: "Missing text parameter." },
        { status: 400 }
      );
    }

    const cacheKey = `${langParam}:${text.toLowerCase()}`;
    const cached = AUDIO_CACHE.get(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": IMMUTABLE_CACHE_HEADER,
          "X-TTS-Cache": "HIT",
        },
      });
    }

    let pending = INFLIGHT_SYNTH.get(cacheKey);
    if (!pending) {
      pending = (async () => {
        try {
          const mp3 = await synthesizeStudioMp3(langParam, text);
          if (mp3) setCache(cacheKey, mp3);
          return mp3;
        } finally {
          INFLIGHT_SYNTH.delete(cacheKey);
        }
      })();
      INFLIGHT_SYNTH.set(cacheKey, pending);
    }

    const result = await pending;
    if (!result) {
      return NextResponse.json(
        { ok: false, error: "TTS synthesis unavailable." },
        { status: 502 }
      );
    }

    return new NextResponse(new Uint8Array(result), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": IMMUTABLE_CACHE_HEADER,
        "X-TTS-Cache": "MISS",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "TTS synthesis unavailable." },
      { status: 502 }
    );
  }
}
