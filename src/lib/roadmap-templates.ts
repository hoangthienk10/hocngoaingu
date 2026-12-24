import { generateRandomId } from "@/lib/crypto";
import type { RoadmapStep } from "@/types/user";
import type { VocabTopic } from "@/types/vocab";

export interface RoadmapTemplate {
  id: string;
  title: string;
  goal: string;
  durationDays: number;
  dailyWordTarget: number;
  targetQuizScore: number;
  topicIds: string[];
  customTasks: string[];
}

export const ROADMAP_TEMPLATES: RoadmapTemplate[] = [
  {
    id: "all-round-14",
    title: "Chinh phục toàn diện 14 ngày",
    goal: "Nắm vững toàn bộ 30 từ cốt lõi cho giao tiếp, công sở và du lịch với điểm Quiz từ 80% trở lên.",
    durationDays: 14,
    dailyWordTarget: 5,
    targetQuizScore: 80,
    topicIds: ["giao-tiep", "cong-so", "du-lich"],
    customTasks: [
      "Luyện nghe phát âm chậm 0.7x và đọc to lại 5 từ khó nhất mỗi tối",
    ],
  },
  {
    id: "office-boost-7",
    title: "Tự tin giao tiếp công sở 7 ngày",
    goal: "Thành thạo từ vựng họp nhóm, email và giao tiếp đồng nghiệp trong 1 tuần.",
    durationDays: 7,
    dailyWordTarget: 5,
    targetQuizScore: 80,
    topicIds: ["giao-tiep", "cong-so"],
    customTasks: [
      "Tự đặt 3 câu tiếng Anh ứng dụng từ vựng công sở vào email hoặc báo cáo tuần",
    ],
  },
  {
    id: "travel-ready-5",
    title: "Du lịch nước ngoài thực chiến 5 ngày",
    goal: "Chuẩn bị nhanh vốn từ sân bay, khách sạn và giao tiếp cơ bản trước chuyến đi.",
    durationDays: 5,
    dailyWordTarget: 5,
    targetQuizScore: 80,
    topicIds: ["du-lich", "giao-tiep"],
    customTasks: [
      "Tập đóng vai check-in sân bay và hỏi đường bằng các câu ví dụ trong Flashcard",
    ],
  },
];

export function generateStepsForRoadmap(options: {
  selectedTopicIds: string[];
  allTopics: VocabTopic[];
  dailyWordTarget: number;
  targetQuizScore: number;
  customTasks?: string[];
}): RoadmapStep[] {
  const {
    selectedTopicIds,
    allTopics,
    dailyWordTarget,
    targetQuizScore,
    customTasks = [],
  } = options;

  const steps: RoadmapStep[] = [];
  const safeDaily = Math.max(1, dailyWordTarget);

  for (const topicId of selectedTopicIds) {
    const topic = allTopics.find((t) => t.id === topicId);
    if (!topic) continue;

    const flashcardDays = Math.max(1, Math.ceil(topic.words.length / safeDaily));

    steps.push({
      id: generateRandomId("step"),
      title: `Học Flashcard: ${topic.title}`,
      description: `Lật thẻ, nghe phát âm và ghi nhớ đủ ${topic.words.length} từ vựng trong chủ đề ${topic.title}.`,
      type: "topic_flashcard",
      topicId: topic.id,
      targetWords: topic.words.length,
      estimatedDays: flashcardDays,
      manualCompleted: false,
    });

    steps.push({
      id: generateRandomId("step"),
      title: `Vượt qua Mini Quiz: ${topic.title}`,
      description: `Hoàn thành Mini Quiz chủ đề ${topic.title} và đạt điểm từ ${targetQuizScore}% trở lên.`,
      type: "topic_quiz",
      topicId: topic.id,
      targetQuizScore,
      estimatedDays: 1,
      manualCompleted: false,
    });
  }

  for (const taskText of customTasks) {
    const trimmed = taskText.trim();
    if (!trimmed) continue;
    steps.push({
      id: generateRandomId("step"),
      title: trimmed,
      description: "Nhiệm vụ thực hành cá nhân do bạn tự thêm vào lộ trình.",
      type: "custom",
      estimatedDays: 1,
      manualCompleted: false,
    });
  }

  return steps;
}
