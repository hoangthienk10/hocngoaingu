import type { KidProgressState } from "@/types/kids";

export interface AchievementBadge {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  unlocked: boolean;
  progressText: string;
}

export function computeAchievementBadges(params: {
  progress: KidProgressState;
  offlineCount: number;
  avgPronunciation: number | null;
  masteredSrsWords: number;
}): AchievementBadge[] {
  const { progress, offlineCount, avgPronunciation, masteredSrsWords } = params;
  const completed = progress.completedSlugs.length;
  const stars = progress.totalStars;
  const streak = progress.streakDays;
  const xp = progress.xp ?? 0;

  return [
    {
      id: "first_lesson",
      title: "Khởi đầu rực rỡ",
      desc: "Hoàn thành bài học đầu tiên",
      emoji: "🌟",
      unlocked: completed >= 1,
      progressText: `${Math.min(1, completed)}/1 bài`,
    },
    {
      id: "five_lessons",
      title: "Bé chăm học",
      desc: "Hoàn thành 5 bài học",
      emoji: "📚",
      unlocked: completed >= 5,
      progressText: `${Math.min(5, completed)}/5 bài`,
    },
    {
      id: "twenty_lessons",
      title: "Nhà thám hiểm nhí",
      desc: "Hoàn thành 20 bài học",
      emoji: "🧭",
      unlocked: completed >= 20,
      progressText: `${Math.min(20, completed)}/20 bài`,
    },
    {
      id: "streak_3",
      title: "Ngọn lửa 3 ngày",
      desc: "Học liên tiếp 3 ngày",
      emoji: "🔥",
      unlocked: streak >= 3,
      progressText: `${Math.min(3, streak)}/3 ngày`,
    },
    {
      id: "streak_7",
      title: "Siêu bền bỉ 7 ngày",
      desc: "Học liên tiếp trọn 1 tuần",
      emoji: "⚡",
      unlocked: streak >= 7,
      progressText: `${Math.min(7, streak)}/7 ngày`,
    },
    {
      id: "stars_15",
      title: "Thợ săn 15 sao",
      desc: "Sưu tầm 15 sao vàng",
      emoji: "⭐",
      unlocked: stars >= 15,
      progressText: `${Math.min(15, stars)}/15 sao`,
    },
    {
      id: "xp_500",
      title: "Chiến binh 500 XP",
      desc: "Tích lũy 500 điểm kinh nghiệm",
      emoji: "🏆",
      unlocked: xp >= 500,
      progressText: `${Math.min(500, xp)}/500 XP`,
    },
    {
      id: "srs_master",
      title: "Trí nhớ siêu phàm",
      desc: "Ôn thuộc 10 từ trong Ôn tập thông minh",
      emoji: "🧠",
      unlocked: masteredSrsWords >= 10,
      progressText: `${Math.min(10, masteredSrsWords)}/10 từ`,
    },
    {
      id: "pronunciation_pro",
      title: "Giọng đọc chuẩn AI",
      desc: "Đạt trung bình phát âm từ 80% trở lên",
      emoji: "🎤",
      unlocked: (avgPronunciation ?? 0) >= 80,
      progressText: avgPronunciation ? `${avgPronunciation}%` : "Chưa thử",
    },
    {
      id: "placement_done",
      title: "Định vị năng lực",
      desc: "Hoàn thành bài Kiểm tra đầu vào",
      emoji: "🎯",
      unlocked: Boolean(progress.lastPlacementLevel),
      progressText: progress.lastPlacementLevel ?? "Chưa làm",
    },
    {
      id: "ai_creator",
      title: "Sáng tạo cùng AI",
      desc: "Tạo ít nhất 1 bài học AI theo sở thích",
      emoji: "🤖",
      unlocked: progress.aiLessons.length >= 1,
      progressText: `${Math.min(1, progress.aiLessons.length)}/1 bài AI`,
    },
    {
      id: "offline_ready",
      title: "Học mọi lúc mọi nơi",
      desc: "Lưu ít nhất 1 bài học ngoại tuyến",
      emoji: "📥",
      unlocked: offlineCount >= 1,
      progressText: `${Math.min(1, offlineCount)}/1 bài`,
    },
  ];
}
