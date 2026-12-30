/**
 * Kid-Safe AI Content Guardrail & Daily Usage Limiter (ages 3-10).
 * Filters unsafe topics/PII before invoking any LLM and enforces daily AI quotas.
 */

const BLOCKED_PATTERNS: RegExp[] = [
  /\b(sex|porn|xxx|nude|naked|hentai|nsfw|erotic|18\+)\b/i,
  /\b(kill|murder|blood|gore|suicide|weapon|gun|bomb|terror|knife|shoot|drug|cocaine|heroin|weed|alcohol|beer|wine|cigarette|vape|smoke)\b/i,
  /\b(gamble|casino|betting|bet|poker|slot)\b/i,
  /\b(hate|racist|curse|fuck|shit|bitch|damn|idiot|stupid)\b/i,
  /(khiêu dâm|bạo lực|giết người|tự tử|ma túy|cá độ|cờ bạc|đánh bạc|vũ khí|súng đạn|rượu bia|thuốc lá|chửi thề|kinh dị|ma quái đáng sợ)/i,
  // Block personal info leakage (emails, phone numbers, home addresses)
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
  /\b0\d{8,10}\b/,
];

// In-memory daily quota tracker per userId (resets automatically by YYYY-MM-DD)
const DAILY_AI_USAGE = new Map<string, { dateKey: string; count: number }>();

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function checkKidSafeTopic(topic: string): {
  safe: boolean;
  reason?: string;
} {
  const cleaned = topic.trim();
  if (cleaned.length < 2) {
    return { safe: false, reason: "Chủ đề cần có ít nhất 2 ký tự." };
  }
  if (cleaned.length > 80) {
    return {
      safe: false,
      reason: "Chủ đề quá dài (tối đa 80 ký tự) để đảm bảo AI tạo nội dung tập trung cho bé.",
    };
  }
  for (const rx of BLOCKED_PATTERNS) {
    if (rx.test(cleaned)) {
      return {
        safe: false,
        reason:
          "Chủ đề chứa nội dung không phù hợp với trẻ em 3–10 tuổi hoặc thông tin cá nhân nhạy cảm. Hãy chọn chủ đề học tập lành mạnh (ví dụ: Động vật, Trái cây, Gia đình, Vũ trụ...).",
      };
    }
  }
  return { safe: true };
}

export function checkAndConsumeAiQuota(
  userId: string,
  dailyLimit: number
): {
  allowed: boolean;
  usedToday: number;
  limit: number;
  remaining: number;
} {
  const safeLimit = Math.min(10, Math.max(1, Math.floor(dailyLimit || 3)));
  const today = todayKey();
  const entry = DAILY_AI_USAGE.get(userId);
  const currentCount = entry && entry.dateKey === today ? entry.count : 0;

  if (currentCount >= safeLimit) {
    return {
      allowed: false,
      usedToday: currentCount,
      limit: safeLimit,
      remaining: 0,
    };
  }

  const nextCount = currentCount + 1;
  DAILY_AI_USAGE.set(userId, { dateKey: today, count: nextCount });
  return {
    allowed: true,
    usedToday: nextCount,
    limit: safeLimit,
    remaining: Math.max(0, safeLimit - nextCount),
  };
}

export function getAiQuotaStatus(userId: string, dailyLimit: number) {
  const safeLimit = Math.min(10, Math.max(1, Math.floor(dailyLimit || 3)));
  const today = todayKey();
  const entry = DAILY_AI_USAGE.get(userId);
  const usedToday = entry && entry.dateKey === today ? entry.count : 0;
  return {
    usedToday,
    limit: safeLimit,
    remaining: Math.max(0, safeLimit - usedToday),
  };
}
