import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";
export const maxDuration = 25;

// In-memory LRU cache to avoid redundant Gemini TTS calls for repeated words/phrases
const AUDIO_CACHE = new Map<string, { data: Buffer; mimeType: string }>();
const MAX_CACHE_ENTRIES = 120;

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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const langParam = searchParams.get("lang") === "en" ? "en" : "vi";
    const speedParam = searchParams.get("speed") === "normal" ? "normal" : "slow";
    const rawText = (searchParams.get("text") ?? "").trim();

    const text = sanitizeTtsText(rawText, langParam).slice(0, 360);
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
          "Cache-Control":
            "public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400",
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

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta", timeout: 14_000 },
    });

    const style =
      langParam === "vi"
        ? "warm, sweet, clear young Vietnamese female teacher speaking gently and cheerfully to young children"
        : speedParam === "slow"
        ? "warm, sweet, crystal-clear young female English teacher pronouncing slowly and distinctly for young children learning English"
        : "warm, sweet, clear young female English teacher speaking naturally and cheerfully to young children";

    const interaction = await ai.interactions.create({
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
        // Leda: youthful, gentle, clear female voice
        speech_config: [{ voice: "Leda" }],
      },
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return NextResponse.json(
        { ok: false, error: "No audio returned by TTS." },
        { status: 502 }
      );
    }

    const buffer = Buffer.from(audio.data, "base64");
    const mimeType = audio.mime_type || "audio/wav";
    setCache(cacheKey, { data: buffer, mimeType });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control":
          "public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400",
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
