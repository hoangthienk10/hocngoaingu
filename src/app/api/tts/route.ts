import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 15;

// In-memory LRU cache + in-flight dedup + 429 circuit breaker
const AUDIO_CACHE = new Map<string, { data: Buffer; mimeType: string }>();
const INFLIGHT_SYNTH = new Map<
  string,
  Promise<{ data: Buffer; mimeType: string } | { rateLimited: true } | null>
>();
const MAX_CACHE_ENTRIES = 180;
let rateLimitedUntilMs = 0;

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

    const text = sanitizeTtsText(rawText, langParam).slice(0, 300);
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

    // Circuit breaker: fail fast in 1ms instead of hanging when Gemini Free Tier quota is exhausted
    if (Date.now() < rateLimitedUntilMs) {
      return NextResponse.json(
        { ok: false, code: "RATE_LIMITED", error: "Gemini TTS daily free quota reached." },
        { status: 429 }
      );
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
      const style =
        langParam === "vi"
          ? "Sweet, clear young Vietnamese female teacher, cheerful and natural."
          : speedParam === "slow"
          ? "Clear young female English teacher, slow and distinct for kids."
          : "Clear young female English teacher, cheerful and natural.";

      // Direct REST call (ZERO hidden SDK retries -> never hangs 25s on 429!)
      pending = (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8_000);
        try {
          const resp = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/interactions",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey,
              },
              signal: controller.signal,
              body: JSON.stringify({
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
              }),
            }
          );

          if (resp.status === 429) {
            rateLimitedUntilMs = Date.now() + 10 * 60_000;
            return { rateLimited: true as const };
          }
          if (!resp.ok) return null;

          const json = (await resp.json()) as {
            steps?: Array<{
              type?: string;
              content?: Array<{
                type?: string;
                data?: string;
                mime_type?: string;
              }>;
            }>;
          };

          let audioData: string | undefined;
          let mimeType = "audio/wav";
          for (const step of json.steps ?? []) {
            if (step.type !== "model_output") continue;
            for (const part of step.content ?? []) {
              if (part.type === "audio" && part.data) {
                audioData = part.data;
                mimeType = part.mime_type || "audio/wav";
              }
            }
          }

          if (!audioData) return null;
          const result = {
            data: Buffer.from(audioData, "base64"),
            mimeType,
          };
          setCache(cacheKey, result);
          return result;
        } catch {
          return null;
        } finally {
          clearTimeout(timer);
          INFLIGHT_SYNTH.delete(cacheKey);
        }
      })();

      INFLIGHT_SYNTH.set(cacheKey, pending);
    }

    const result = await pending;
    if (result && "rateLimited" in result) {
      return NextResponse.json(
        { ok: false, code: "RATE_LIMITED", error: "Gemini TTS daily free quota reached." },
        { status: 429 }
      );
    }
    if (!result) {
      return NextResponse.json(
        { ok: false, error: "TTS synthesis unavailable." },
        { status: 502 }
      );
    }

    return new NextResponse(new Uint8Array(result.data), {
      status: 200,
      headers: {
        "Content-Type": result.mimeType,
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
