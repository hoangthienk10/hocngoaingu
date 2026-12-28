import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";
export const maxDuration = 25;

// In-memory LRU cache + in-flight dedup map on warm serverless instances
const AUDIO_CACHE = new Map<string, { data: Buffer; mimeType: string }>();
const INFLIGHT_SYNTH = new Map<
  string,
  Promise<{ data: Buffer; mimeType: string } | null>
>();
const MAX_CACHE_ENTRIES = 180;

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey = "";

function getAiClient(apiKey: string): GoogleGenAI {
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta", timeout: 14_000 },
    });
  }
  return cachedAiClient;
}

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

function setCache(key: string, value: { data: Buffer; mimeType: string }) {
  if (AUDIO_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = AUDIO_CACHE.keys().next().value;
    if (oldestKey) AUDIO_CACHE.delete(oldestKey);
  }
  AUDIO_CACHE.set(key, value);
}

const IMMUTABLE_CACHE_HEADER =
  "public, max-age=31536000, s-maxage=31536000, immutable";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const langParam = searchParams.get("lang") === "en" ? "en" : "vi";
    const speedParam = searchParams.get("speed") === "normal" ? "normal" : "slow";
    const rawText = (searchParams.get("text") ?? "").trim();

    const text = sanitizeTtsText(rawText, langParam).slice(0, 320);
    if (!text) {
      return NextResponse.json(
        { ok: false, error: "Missing text parameter." },
        { status: 400 }
      );
    }

    const cacheKey = `${langParam}:${speedParam}:${text}`;
    const cached = AUDIO_CACHE.get(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached.data), {
        status: 200,
        headers: {
          "Content-Type": cached.mimeType,
          "Cache-Control": IMMUTABLE_CACHE_HEADER,
          "X-TTS-Cache": "HIT",
        },
      });
    }

    const apiKey = (
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      ""
    ).trim();

    if (!apiKey) {
      return NextResponse.json(
        { ok: false, error: "TTS service not configured." },
        { status: 503 }
      );
    }

    let pending = INFLIGHT_SYNTH.get(cacheKey);
    if (!pending) {
      const ai = getAiClient(apiKey);
      const style =
        langParam === "vi"
          ? "Sweet, clear young Vietnamese female teacher, cheerful and natural."
          : speedParam === "slow"
          ? "Clear young female English teacher, slow and distinct for kids."
          : "Clear young female English teacher, cheerful and natural.";

      pending = ai.interactions
        .create({
          model: "gemini-3.8-flash-lite-tts",
          input: [
            {
              type: "user_input",
              content: [
                {
                  type: "text",
                  text,
                  annotations: [
                    {
                      type: "speech_metadata",
                      style,
                    },
                  ],
                },
              ],
            },
          ],
          store: false,
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [{ voice: "Leda" }],
          },
        })
        .then((interaction) => {
          const audio = interaction.output_audio;
          if (!audio?.data) return null;
          const result = {
            data: Buffer.from(audio.data, "base64"),
            mimeType: audio.mime_type || "audio/wav",
          };
          setCache(cacheKey, result);
          return result;
        })
        .finally(() => {
          INFLIGHT_SYNTH.delete(cacheKey);
        });

      INFLIGHT_SYNTH.set(cacheKey, pending);
    }

    const synthesized = await pending;
    if (!synthesized) {
      return NextResponse.json(
        { ok: false, error: "No audio returned by TTS." },
        { status: 502 }
      );
    }

    return new NextResponse(new Uint8Array(synthesized.data), {
      status: 200,
      headers: {
        "Content-Type": synthesized.mimeType,
        "Cache-Control": IMMUTABLE_CACHE_HEADER,
        "X-TTS-Cache": "MISS",
      },
    });
  } catch (err) {
    console.warn(
      "[API TTS] Failed to synthesize audio:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { ok: false, error: "TTS synthesis unavailable." },
      { status: 502 }
    );
  }
}
