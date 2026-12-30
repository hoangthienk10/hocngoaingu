import { getBaseKidLessons } from "@/lib/kids-content";
import type { EstimatedCefrLevel } from "@/types/admin";
import type { KidProgressState, KidStage } from "@/types/kids";

export const STAGE_ORDER: KidStage[] = [
  "preschool",
  "primary_1_2",
  "primary_3_5",
];

export interface StageUnlockInfo {
  stage: KidStage;
  unlocked: boolean;
  reason: string;
  prerequisiteStage: KidStage | null;
  prereqCompletedCount: number;
  prereqTotalCount: number;
}

export interface LevelUpQuestion {
  id: string;
  promptVi: string;
  audioEn?: string;
  visualEmoji: string;
  options: Array<{
    labelEn: string;
    labelVi: string;
    emoji: string;
  }>;
  correctLabelEn: string;
  praiseVi: string;
}

const LEVEL_RANK: Record<Exclude<EstimatedCefrLevel, null>, number> = {
  "Pre-A1": 0,
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
};

export function getStageIndex(stage: KidStage): number {
  return STAGE_ORDER.indexOf(stage);
}

export function getStageTargetCefr(
  stage: KidStage
): Exclude<EstimatedCefrLevel, null> {
  if (stage === "preschool") return "Pre-A1";
  if (stage === "primary_1_2") return "A1";
  return "A2";
}

export function getStageCompletion(
  stage: KidStage,
  completedSlugs: string[]
): { completed: number; total: number; allDone: boolean } {
  const baseLessons = getBaseKidLessons().filter((l) => l.stage === stage);
  const completed = baseLessons.filter((l) =>
    completedSlugs.includes(l.slug)
  ).length;
  return {
    completed,
    total: baseLessons.length,
    allDone: baseLessons.length > 0 && completed >= baseLessons.length,
  };
}

/**
 * Determines which curriculum stages are unlocked for the learner.
 * - `preschool` is always unlocked.
 * - Learner's registered `accountStage` (and any stage below it) is unlocked.
 * - Higher stages unlock ONLY when:
 *   1. All core lessons of the previous stage are completed, OR
 *   2. The learner passed the Level-Up / Placement test for that stage (`lastPlacementLevel`).
 */
export function computeStageUnlockMap(params: {
  accountStage: KidStage;
  progress: KidProgressState;
  accountEstimatedLevel?: EstimatedCefrLevel;
}): Record<KidStage, StageUnlockInfo> {
  const { accountStage, progress } = params;
  const baseStageIdx = getStageIndex(accountStage);
  const placementLevel = progress.lastPlacementLevel ?? null;
  const placementRank = placementLevel ? LEVEL_RANK[placementLevel] : -1;

  const preschoolComp = getStageCompletion("preschool", progress.completedSlugs);
  const primary12Comp = getStageCompletion(
    "primary_1_2",
    progress.completedSlugs
  );

  // Preschool: always unlocked
  const preschoolInfo: StageUnlockInfo = {
    stage: "preschool",
    unlocked: true,
    reason: "Cấp độ khởi đầu",
    prerequisiteStage: null,
    prereqCompletedCount: 0,
    prereqTotalCount: 0,
  };

  // Primary 1-2: unlocked if accountStage >= primary_1_2 OR completed all preschool lessons OR passed A1+ level-up test
  const primary12Unlocked =
    baseStageIdx >= 1 || preschoolComp.allDone || placementRank >= 1;
  const primary12Info: StageUnlockInfo = {
    stage: "primary_1_2",
    unlocked: primary12Unlocked,
    reason:
      baseStageIdx >= 1
        ? "Cấp độ mặc định của bé"
        : preschoolComp.allDone
        ? "Đã hoàn thành hết chương trình Mầm non"
        : placementRank >= 1
        ? "Đã vượt qua bài kiểm tra lên cấp Lớp 1 – 2"
        : `Hoàn thành hết ${preschoolComp.total} bài Mầm non (${preschoolComp.completed}/${preschoolComp.total}) hoặc vượt qua bài kiểm tra lên cấp`,
    prerequisiteStage: "preschool",
    prereqCompletedCount: preschoolComp.completed,
    prereqTotalCount: preschoolComp.total,
  };

  // Primary 3-5: unlocked if accountStage >= primary_3_5 OR (primary12Unlocked && completed all primary_1_2 lessons) OR passed A2+ level-up test
  const primary35Unlocked =
    baseStageIdx >= 2 ||
    (primary12Unlocked && primary12Comp.allDone) ||
    placementRank >= 2;
  const primary35Info: StageUnlockInfo = {
    stage: "primary_3_5",
    unlocked: primary35Unlocked,
    reason:
      baseStageIdx >= 2
        ? "Cấp độ mặc định của bé"
        : primary12Comp.allDone
        ? "Đã hoàn thành hết chương trình Lớp 1 – 2"
        : placementRank >= 2
        ? "Đã vượt qua bài kiểm tra lên cấp Lớp 3 – 5"
        : `Hoàn thành hết ${primary12Comp.total} bài Lớp 1 – 2 (${primary12Comp.completed}/${primary12Comp.total}) hoặc vượt qua bài kiểm tra lên cấp`,
    prerequisiteStage: "primary_1_2",
    prereqCompletedCount: primary12Comp.completed,
    prereqTotalCount: primary12Comp.total,
  };

  return {
    preschool: preschoolInfo,
    primary_1_2: primary12Info,
    primary_3_5: primary35Info,
  };
}

/**
 * Kid-friendly, audio-guided 5-question Level-Up Tests.
 * Passing score: >= 4/5 (80%).
 */
export const LEVEL_UP_TESTS: Record<
  Exclude<KidStage, "preschool">,
  {
    title: string;
    subtitleVi: string;
    targetCefr: Exclude<EstimatedCefrLevel, null>;
    passMinCorrect: number;
    questions: LevelUpQuestion[];
  }
> = {
  primary_1_2: {
    title: "Bài kiểm tra lên cấp Tiểu học Lớp 1 – 2",
    subtitleVi:
      "Bé hãy nghe thật kỹ và chọn đúng hình ảnh nhé! Đúng từ 4/5 câu sẽ mở khóa ngay chương trình Lớp 1 – 2.",
    targetCefr: "A1",
    passMinCorrect: 4,
    questions: [
      {
        id: "lu-12-1",
        promptVi: "Bé hãy bấm loa nghe và chọn đúng màu sắc nhé!",
        audioEn: "Yellow",
        visualEmoji: "🌈",
        options: [
          { labelEn: "Red", labelVi: "Màu đỏ", emoji: "🟥" },
          { labelEn: "Yellow", labelVi: "Màu vàng", emoji: "🟨" },
          { labelEn: "Blue", labelVi: "Màu xanh dương", emoji: "🟦" },
        ],
        correctLabelEn: "Yellow",
        praiseVi: "Giỏi quá! Yellow là màu vàng rực rỡ!",
      },
      {
        id: "lu-12-2",
        promptVi: "Bạn động vật này tiếng Anh gọi là gì nhỉ?",
        audioEn: "Elephant",
        visualEmoji: "🐘",
        options: [
          { labelEn: "Cat", labelVi: "Con mèo", emoji: "🐱" },
          { labelEn: "Elephant", labelVi: "Con voi", emoji: "🐘" },
          { labelEn: "Duck", labelVi: "Con vịt", emoji: "🦆" },
        ],
        correctLabelEn: "Elephant",
        praiseVi: "Xuất sắc! Elephant là chú voi có chiếc vòi dài!",
      },
      {
        id: "lu-12-3",
        promptVi: "Nghe xem Cô Thỏ vừa gọi tên màu nào nhé!",
        audioEn: "Green",
        visualEmoji: "🎨",
        options: [
          { labelEn: "Green", labelVi: "Màu xanh lá", emoji: "🟩" },
          { labelEn: "Pink", labelVi: "Màu hồng", emoji: "🩷" },
          { labelEn: "Red", labelVi: "Màu đỏ", emoji: "🟥" },
        ],
        correctLabelEn: "Green",
        praiseVi: "Tuyệt vời! Green là màu xanh lá cây!",
      },
      {
        id: "lu-12-4",
        promptVi: "Chú chó con đáng yêu tiếng Anh là từ nào?",
        audioEn: "Dog",
        visualEmoji: "🐶",
        options: [
          { labelEn: "Dog", labelVi: "Con chó", emoji: "🐶" },
          { labelEn: "Lion", labelVi: "Sư tử", emoji: "🦁" },
          { labelEn: "Rabbit", labelVi: "Con thỏ", emoji: "🐰" },
        ],
        correctLabelEn: "Dog",
        praiseVi: "Đúng rồi! Dog là chú chó con gâu gâu!",
      },
      {
        id: "lu-12-5",
        promptVi: "Nghe câu tiếng Anh và chọn đúng bạn nhỏ nhé!",
        audioEn: "The flower is pink.",
        visualEmoji: "✨",
        options: [
          { labelEn: "Blue whale", labelVi: "Cá voi xanh", emoji: "🐳" },
          { labelEn: "Pink flower", labelVi: "Hoa màu hồng", emoji: "🌸" },
          { labelEn: "Green frog", labelVi: "Ếch xanh lá", emoji: "🐸" },
        ],
        correctLabelEn: "Pink flower",
        praiseVi: "Hoan hô! Pink flower là bông hoa màu hồng!",
      },
    ],
  },
  primary_3_5: {
    title: "Bài kiểm tra lên cấp Tiểu học Lớp 3 – 5",
    subtitleVi:
      "Bé hãy nghe và chọn đáp án đúng nhất! Đạt từ 4/5 câu sẽ mở khóa ngay chương trình Lớp 3 – 5.",
    targetCefr: "A2",
    passMinCorrect: 4,
    questions: [
      {
        id: "lu-35-1",
        promptVi: "Nghe từ tiếng Anh và chọn đúng người thân trong gia đình nhé!",
        audioEn: "Grandmother",
        visualEmoji: "🏡",
        options: [
          { labelEn: "Mother", labelVi: "Mẹ", emoji: "👩" },
          { labelEn: "Grandmother", labelVi: "Bà", emoji: "👵" },
          { labelEn: "Sister", labelVi: "Chị / Em gái", emoji: "👧" },
        ],
        correctLabelEn: "Grandmother",
        praiseVi: "Rất chính xác! Grandmother là bà của em!",
      },
      {
        id: "lu-35-2",
        promptVi: "Đồ dùng học tập nào giúp em viết bài trong vở?",
        audioEn: "Pencil",
        visualEmoji: "🎒",
        options: [
          { labelEn: "Pencil", labelVi: "Bút chì", emoji: "✏️" },
          { labelEn: "Ruler", labelVi: "Thước kẻ", emoji: "📏" },
          { labelEn: "Eraser", labelVi: "Cục tẩy", emoji: "🧽" },
        ],
        correctLabelEn: "Pencil",
        praiseVi: "Siêu giỏi! Pencil là chiếc bút chì!",
      },
      {
        id: "lu-35-3",
        promptVi: "Nghe câu sau và chọn bức tranh đúng nhất nhé!",
        audioEn: "I have a new book in my school bag.",
        visualEmoji: "🏫",
        options: [
          { labelEn: "Book", labelVi: "Quyển sách", emoji: "📚" },
          { labelEn: "Apple", labelVi: "Quả táo", emoji: "🍎" },
          { labelEn: "Cat", labelVi: "Con mèo", emoji: "🐱" },
        ],
        correctLabelEn: "Book",
        praiseVi: "Tuyệt vời! Book là quyển sách trong cặp đi học!",
      },
      {
        id: "lu-35-4",
        promptVi: "Từ tiếng Anh nào có nghĩa là 'Bố / Cha'?",
        audioEn: "Father",
        visualEmoji: "👨",
        options: [
          { labelEn: "Brother", labelVi: "Anh / Em trai", emoji: "👦" },
          { labelEn: "Father", labelVi: "Bố / Cha", emoji: "👨" },
          { labelEn: "Teacher", labelVi: "Thầy / Cô giáo", emoji: "👩‍🏫" },
        ],
        correctLabelEn: "Father",
        praiseVi: "Đúng rồi! Father là bố của em!",
      },
      {
        id: "lu-35-5",
        promptVi: "Nghe câu và chọn đồ vật em dùng để kẻ đường thẳng nhé!",
        audioEn: "Please pass me the ruler.",
        visualEmoji: "📐",
        options: [
          { labelEn: "Notebook", labelVi: "Quyển vở", emoji: "📓" },
          { labelEn: "School bag", labelVi: "Cặp sách", emoji: "🎒" },
          { labelEn: "Ruler", labelVi: "Thước kẻ", emoji: "📏" },
        ],
        correctLabelEn: "Ruler",
        praiseVi: "Xuất sắc! Ruler là chiếc thước kẻ!",
      },
    ],
  },
};
