import preschoolFlagshipRaw from "@/data/lessons-preschool.json";
import primary12FlagshipRaw from "@/data/lessons-primary-1-2.json";
import primary35FlagshipRaw from "@/data/lessons-primary-3-5.json";
import {
  toKidLessonSummary,
  type KidDifficulty,
  type KidLesson,
  type KidLessonSummary,
  type KidQuizItem,
  type KidStage,
  type KidStoryLine,
  type KidVocabCard,
  type StageCurriculumStats,
  type TopicDifficultyStat,
} from "@/types/kids";

interface FlagshipFile {
  stage: KidStage;
  chapters: string[];
  lessons: KidLesson[];
}

type WordTuple = readonly [word: string, ipa: string, emoji: string, meaningVi: string];

interface TopicBank {
  topic: string;
  englishTopic: string;
  iconEmoji: string;
  themeColor: KidLesson["themeColor"];
  words: readonly WordTuple[];
}

const CARD_BGS = [
  "bg-rose-50 border-rose-200",
  "bg-sky-50 border-sky-200",
  "bg-amber-50 border-amber-200",
  "bg-emerald-50 border-emerald-200",
  "bg-violet-50 border-violet-200",
] as const;

const THEME_COLORS: readonly KidLesson["themeColor"][] = [
  "rose",
  "amber",
  "sky",
  "emerald",
  "violet",
  "orange",
];

// ============================================================================
// 50 DISTINCT SUB-THEMES / SCENARIOS ORDERED FROM EASY -> MEDIUM -> HARD
// (18 Easy + 17 Medium + 15 Hard = 50 lessons per topic × 20 topics = 1,000/stage)
// ============================================================================
interface ScenarioSlot {
  slotIndex: number; // 0..49
  difficulty: KidDifficulty;
  titlePrefixVi: string;
  titleSuffixEn: string;
  /** Optional contextual modifier for Medium/Hard to ensure distinct phrases across all 50 slots */
  modEn?: string;
  modVi?: string;
  sentenceEn: (w: string) => string;
  sentenceVi: (m: string) => string;
}

const EASY_SCENARIOS: ReadonlyArray<{
  prefixVi: string;
  suffixEn: string;
  sentenceEn: (w: string) => string;
  sentenceVi: (m: string) => string;
}> = [
  { prefixVi: "Làm quen đầu tiên:", suffixEn: "First Look", sentenceEn: (w) => `Look! This is ${w}.`, sentenceVi: (m) => `Nhìn kìa! Đây là ${m}.` },
  { prefixVi: "Nhận biết cơ bản:", suffixEn: "Basic Discovery", sentenceEn: (w) => `I see ${w} right here.`, sentenceVi: (m) => `Bé nhìn thấy ${m} ngay đây.` },
  { prefixVi: "Khám phá buổi sáng:", suffixEn: "Morning Fun", sentenceEn: (w) => `Good morning! Look at ${w}.`, sentenceVi: (m) => `Chào buổi sáng! Cùng ngắm ${m} nhé.` },
  { prefixVi: "Bé gọi tên chuẩn:", suffixEn: "Say It Clear", sentenceEn: (w) => `Can you say ${w}?`, sentenceVi: (m) => `Bé có thể đọc to từ ${m} không?` },
  { prefixVi: "Góc nhìn đáng yêu:", suffixEn: "Cute Corner", sentenceEn: (w) => `What a lovely ${w}!`, sentenceVi: (m) => `Thật là ${m} đáng yêu quá!` },
  { prefixVi: "Cùng bé chỉ tay:", suffixEn: "Point and Learn", sentenceEn: (w) => `Point to ${w} with me.`, sentenceVi: (m) => `Bé hãy cùng chỉ tay vào ${m} nhé.` },
  { prefixVi: "Bức tranh rực rỡ:", suffixEn: "Bright Picture", sentenceEn: (w) => `This picture shows ${w}.`, sentenceVi: (m) => `Bức tranh này vẽ ${m} thật đẹp.` },
  { prefixVi: "Giờ học vui vẻ:", suffixEn: "Happy Time", sentenceEn: (w) => `I like ${w} very much.`, sentenceVi: (m) => `Bé rất yêu thích ${m}.` },
  { prefixVi: "Khám phá quanh nhà:", suffixEn: "Around Home", sentenceEn: (w) => `We find ${w} nearby.`, sentenceVi: (m) => `Chúng mình thấy ${m} ở ngay gần đây.` },
  { prefixVi: "Dạo chơi cuối tuần:", suffixEn: "Weekend Walk", sentenceEn: (w) => `Today we meet ${w}.`, sentenceVi: (m) => `Hôm nay chúng mình gặp gỡ ${m}.` },
  { prefixVi: "Hộp quà bí mật:", suffixEn: "Mystery Box", sentenceEn: (w) => `Inside the box is ${w}.`, sentenceVi: (m) => `Bên trong hộp quà có ${m}.` },
  { prefixVi: "Vườn cổ tích nhỏ:", suffixEn: "Fairy Garden", sentenceEn: (w) => `Here comes ${w} to say hi.`, sentenceVi: (m) => `Đây là ${m} đang vẫy chào bé.` },
  { prefixVi: "Chuyến đi ngắn vui:", suffixEn: "Mini Trip", sentenceEn: (w) => `Let us visit ${w} together.`, sentenceVi: (m) => `Chúng mình cùng đi ngắm ${m} nhé.` },
  { prefixVi: "Tập đọc thật to:", suffixEn: "Read Aloud", sentenceEn: (w) => `Read ${w} loudly and clearly.`, sentenceVi: (m) => `Hãy đọc to và rõ ràng từ ${m} nhé.` },
  { prefixVi: "Ghi nhớ nhanh chóng:", suffixEn: "Quick Memory", sentenceEn: (w) => `I remember ${w} easily.`, sentenceVi: (m) => `Bé ghi nhớ từ ${m} thật dễ dàng.` },
  { prefixVi: "Bé chia sẻ cùng bạn:", suffixEn: "Share With Friends", sentenceEn: (w) => `Let me show you ${w}.`, sentenceVi: (m) => `Để mình giới thiệu cho bạn ${m} nhé.` },
  { prefixVi: "Trò chơi tìm hình:", suffixEn: "Picture Match", sentenceEn: (w) => `Find ${w} on the screen.`, sentenceVi: (m) => `Bé hãy tìm hình ${m} trên màn hình.` },
  { prefixVi: "Tổng hợp Cơ bản:", suffixEn: "Basic Review", sentenceEn: (w) => `Now I know ${w} well.`, sentenceVi: (m) => `Giờ bé đã nhớ rất rõ ${m} rồi.` },
];

const MEDIUM_SCENARIOS: ReadonlyArray<{
  prefixVi: string;
  suffixEn: string;
  modEn: string;
  modVi: string;
  sentenceEn: (w: string) => string;
  sentenceVi: (m: string) => string;
}> = [
  { prefixVi: "Mở rộng miêu tả:", suffixEn: "Big Discovery", modEn: "Big", modVi: "to lớn", sentenceEn: (w) => `Look at that ${w} over there.`, sentenceVi: (m) => `Hãy nhìn ${m} ở đằng kia kìa.` },
  { prefixVi: "Quan sát tinh tế:", suffixEn: "Little Wonders", modEn: "Little", modVi: "nhỏ xinh", sentenceEn: (w) => `I found a ${w} today.`, sentenceVi: (m) => `Hôm nay em thấy một ${m}.` },
  { prefixVi: "Sắc màu sinh động:", suffixEn: "Bright Scenes", modEn: "Bright", modVi: "tươi sáng", sentenceEn: (w) => `Everything looks lively with ${w}.`, sentenceVi: (m) => `Mọi thứ thêm sinh động với ${m}.` },
  { prefixVi: "Niềm vui mỗi ngày:", suffixEn: "Happy Moments", modEn: "Happy", modVi: "vui vẻ", sentenceEn: (w) => `We smile when we see ${w}.`, sentenceVi: (m) => `Chúng em mỉm cười khi thấy ${m}.` },
  { prefixVi: "Tươi mới buổi sớm:", suffixEn: "Fresh Start", modEn: "Fresh", modVi: "tươi mới", sentenceEn: (w) => `In the morning I enjoy ${w}.`, sentenceVi: (m) => `Buổi sáng em rất thích ${m}.` },
  { prefixVi: "Xinh xắn quanh em:", suffixEn: "Pretty Things", modEn: "Pretty", modVi: "xinh đẹp", sentenceEn: (w) => `She draws a ${w} in her book.`, sentenceVi: (m) => `Bạn ấy vẽ hình ${m} vào vở.` },
  { prefixVi: "Ấm áp yêu thương:", suffixEn: "Warm Feelings", modEn: "Warm", modVi: "ấm áp", sentenceEn: (w) => `Everyone loves ${w} at home.`, sentenceVi: (m) => `Cả nhà đều yêu quý ${m}.` },
  { prefixVi: "Mát lành thiên nhiên:", suffixEn: "Cool Breeze", modEn: "Cool", modVi: "mát mẻ", sentenceEn: (w) => `It feels wonderful near ${w}.`, sentenceVi: (m) => `Thật dễ chịu khi có ${m}.` },
  { prefixVi: "Nhanh nhẹn hoạt bát:", suffixEn: "Fast Motion", modEn: "Fast", modVi: "nhanh nhẹn", sentenceEn: (w) => `Watch how active ${w} can be.`, sentenceVi: (m) => `Xem ${m} thật năng động làm sao.` },
  { prefixVi: "Gọn gàng sạch sẽ:", suffixEn: "Clean Habits", modEn: "Clean", modVi: "sạch sẽ", sentenceEn: (w) => `We always keep ${w} neat.`, sentenceVi: (m) => `Chúng em luôn giữ gìn ${m}.` },
  { prefixVi: "Mềm mại dịu êm:", suffixEn: "Soft Touch", modEn: "Soft", modVi: "mềm mại", sentenceEn: (w) => `This ${w} feels very gentle.`, sentenceVi: (m) => `Cảm giác về ${m} thật êm ái.` },
  { prefixVi: "Thân thiện hòa đồng:", suffixEn: "Kind World", modEn: "Sweet", modVi: "dễ thương", sentenceEn: (w) => `My friend talks about ${w}.`, sentenceVi: (m) => `Bạn của em kể chuyện về ${m}.` },
  { prefixVi: "Đồ mới tinh tươm:", suffixEn: "Brand New", modEn: "New", modVi: "mới tinh", sentenceEn: (w) => `I am excited about ${w}.`, sentenceVi: (m) => `Em rất hào hứng với ${m}.` },
  { prefixVi: "Điều tuyệt vời nhất:", suffixEn: "Best Choice", modEn: "Nice", modVi: "tuyệt đẹp", sentenceEn: (w) => `We talk about ${w} in class.`, sentenceVi: (m) => `Trong lớp chúng em học về ${m}.` },
  { prefixVi: "Hào hứng khám phá:", suffixEn: "Fun Adventure", modEn: "Fun", modVi: "vui nhộn", sentenceEn: (w) => `Learning about ${w} is exciting.`, sentenceVi: (m) => `Tìm hiểu về ${m} thật là thú vị.` },
  { prefixVi: "Sắc vàng rực rỡ:", suffixEn: "Golden Glow", modEn: "Golden", modVi: "lấp lánh", sentenceEn: (w) => `Look how shiny ${w} is today.`, sentenceVi: (m) => `Nhìn xem ${m} hôm nay thật nổi bật.` },
  { prefixVi: "Tổng hợp Trung bình:", suffixEn: "Medium Review", modEn: "Smart", modVi: "thông minh", sentenceEn: (w) => `I can describe ${w} clearly now.`, sentenceVi: (m) => `Giờ em có thể miêu tả rõ về ${m}.` },
];

const HARD_SCENARIOS: ReadonlyArray<{
  prefixVi: string;
  suffixEn: string;
  modEn: string;
  modVi: string;
  sentenceEn: (w: string) => string;
  sentenceVi: (m: string) => string;
}> = [
  { prefixVi: "Giao tiếp thực tế:", suffixEn: "Real Conversation", modEn: "Choose", modVi: "Chọn", sentenceEn: (w) => `Let us ${w} carefully together.`, sentenceVi: (m) => `Chúng ta hãy cùng ${m} thật cẩn thận.` },
  { prefixVi: "Hành trình thám hiểm:", suffixEn: "Explorer Quest", modEn: "Explore", modVi: "Khám phá", sentenceEn: (w) => `Today we will ${w} step by step.`, sentenceVi: (m) => `Hôm nay chúng ta sẽ cùng ${m} từng bước.` },
  { prefixVi: "Kể chuyện sáng tạo:", suffixEn: "Creative Story", modEn: "Describe", modVi: "Miêu tả", sentenceEn: (w) => `Can you ${w} in a full sentence?`, sentenceVi: (m) => `Em hãy ${m} bằng một câu đầy đủ nhé.` },
  { prefixVi: "Chia sẻ hiểu biết:", suffixEn: "Share Knowledge", modEn: "Share", modVi: "Chia sẻ về", sentenceEn: (w) => `I love to ${w} with my friends.`, sentenceVi: (m) => `Em rất thích ${m} cùng bạn bè.` },
  { prefixVi: "Luyện tập nâng cao:", suffixEn: "Skill Builder", modEn: "Find", modVi: "Tìm kiếm", sentenceEn: (w) => `We work as a team to ${w}.`, sentenceVi: (m) => `Cả nhóm cùng hợp sức để ${m}.` },
  { prefixVi: "Ước mơ và Dự định:", suffixEn: "Future Plans", modEn: "Draw", modVi: "Vẽ hình", sentenceEn: (w) => `In art club we ${w} neatly.`, sentenceVi: (m) => `Ở câu lạc bộ mỹ thuật chúng em ${m} thật đẹp.` },
  { prefixVi: "Bảo vệ và Gìn giữ:", suffixEn: "Care and Protect", modEn: "Protect", modVi: "Bảo vệ", sentenceEn: (w) => `Everyone should help ${w} every day.`, sentenceVi: (m) => `Mọi người hãy chung tay ${m} mỗi ngày.` },
  { prefixVi: "Trải nghiệm thực hành:", suffixEn: "Hands-on Practice", modEn: "Count", modVi: "Đếm số", sentenceEn: (w) => `Let us ${w} accurately right now.`, sentenceVi: (m) => `Cùng nhau ${m} thật chính xác nào.` },
  { prefixVi: "Quan sát khoa học:", suffixEn: "Smart Observation", modEn: "Watch", modVi: "Quan sát", sentenceEn: (w) => `We pause to ${w} with curiosity.`, sentenceVi: (m) => `Chúng em dừng lại để ${m} đầy tò mò.` },
  { prefixVi: "Thử thách trí nhớ:", suffixEn: "Memory Challenge", modEn: "Remember", modVi: "Ghi nhớ", sentenceEn: (w) => `It is easy to ${w} after practice.`, sentenceVi: (m) => `Thật dễ dàng để ${m} sau khi luyện tập.` },
  { prefixVi: "Sân chơi ngôn ngữ:", suffixEn: "Language Arena", modEn: "Compare", modVi: "So sánh", sentenceEn: (w) => `In this challenge we ${w} clearly.`, sentenceVi: (m) => `Trong thử thách này em hãy ${m} thật rõ.` },
  { prefixVi: "Thuyết trình nhí:", suffixEn: "Young Presenter", modEn: "Present", modVi: "Giới thiệu", sentenceEn: (w) => `I proudly ${w} in front of class.`, sentenceVi: (m) => `Em tự tin ${m} trước cả lớp học.` },
  { prefixVi: "Nhà vô địch nhí:", suffixEn: "Champion Round", modEn: "Enjoy", modVi: "Tận hưởng", sentenceEn: (w) => `Our class loves to ${w} on weekends.`, sentenceVi: (m) => `Lớp em rất thích ${m} vào dịp cuối tuần.` },
  { prefixVi: "Đấu trường từ vựng:", suffixEn: "Mastery Test", modEn: "Study", modVi: "Học sâu về", sentenceEn: (w) => `We ${w} to earn extra gold stars.`, sentenceVi: (m) => `Chúng em ${m} để giành thêm nhiều sao vàng.` },
  { prefixVi: "Chinh phục đỉnh cao:", suffixEn: "Grand Finale", modEn: "Master", modVi: "Làm chủ chủ đề", sentenceEn: (w) => `Congratulations! You can ${w} today.`, sentenceVi: (m) => `Chúc mừng! Hôm nay em đã ${m} rồi.` },
];

const SCENARIO_SLOTS: ScenarioSlot[] = [
  ...EASY_SCENARIOS.map((s, i) => ({
    slotIndex: i,
    difficulty: "easy" as const,
    titlePrefixVi: s.prefixVi,
    titleSuffixEn: s.suffixEn,
    sentenceEn: s.sentenceEn,
    sentenceVi: s.sentenceVi,
  })),
  ...MEDIUM_SCENARIOS.map((s, i) => ({
    slotIndex: 18 + i,
    difficulty: "medium" as const,
    titlePrefixVi: s.prefixVi,
    titleSuffixEn: s.suffixEn,
    modEn: s.modEn,
    modVi: s.modVi,
    sentenceEn: s.sentenceEn,
    sentenceVi: s.sentenceVi,
  })),
  ...HARD_SCENARIOS.map((s, i) => ({
    slotIndex: 35 + i,
    difficulty: "hard" as const,
    titlePrefixVi: s.prefixVi,
    titleSuffixEn: s.suffixEn,
    modEn: s.modEn,
    modVi: s.modVi,
    sentenceEn: s.sentenceEn,
    sentenceVi: s.sentenceVi,
  })),
];

// ============================================================================
// 60 RICH AGE-APPROPRIATE TOPIC BANKS (20 TOPICS PER AGE GROUP)
// ============================================================================
const PRESCHOOL_BANKS: readonly TopicBank[] = [
  {
    topic: "Màu sắc & Hình dạng",
    englishTopic: "Colors and Shapes",
    iconEmoji: "🌈",
    themeColor: "rose",
    words: [
      ["Red", "/red/", "🟥", "Màu đỏ"],
      ["Blue", "/bluː/", "🟦", "Màu xanh dương"],
      ["Yellow", "/ˈjel.oʊ/", "🟨", "Màu vàng"],
      ["Green", "/ɡriːn/", "🟩", "Màu xanh lá"],
      ["Pink", "/pɪŋk/", "🩷", "Màu hồng"],
      ["Purple", "/ˈpɜːr.pəl/", "🟪", "Màu tím"],
      ["Brown", "/braʊn/", "🟫", "Màu nâu"],
      ["White", "/waɪt/", "⬜", "Màu trắng"],
      ["Black", "/blæk/", "⬛", "Màu đen"],
      ["Circle", "/ˈsɜːr.kəl/", "🔵", "Hình tròn"],
      ["Square", "/skwer/", "🟧", "Hình vuông"],
      ["Triangle", "/ˈtraɪ.æŋ.ɡəl/", "🔺", "Hình tam giác"],
      ["Star", "/stɑːr/", "⭐", "Hình ngôi sao"],
      ["Heart", "/hɑːrt/", "❤️", "Hình trái tim"],
      ["Oval", "/ˈoʊ.vəl/", "🥚", "Hình bầu dục"],
    ],
  },
  {
    topic: "Số đếm & Chữ cái",
    englishTopic: "Numbers and Letters",
    iconEmoji: "🔢",
    themeColor: "amber",
    words: [
      ["One", "/wʌn/", "1️⃣", "Số một"],
      ["Two", "/tuː/", "2️⃣", "Số hai"],
      ["Three", "/θriː/", "3️⃣", "Số ba"],
      ["Four", "/fɔːr/", "4️⃣", "Số bốn"],
      ["Five", "/faɪv/", "5️⃣", "Số năm"],
      ["Six", "/sɪks/", "6️⃣", "Số sáu"],
      ["Seven", "/ˈsev.ən/", "7️⃣", "Số bảy"],
      ["Eight", "/eɪt/", "8️⃣", "Số tám"],
      ["Nine", "/naɪn/", "9️⃣", "Số chín"],
      ["Ten", "/ten/", "🔟", "Số mười"],
      ["Letter", "/ˈlet.ər/", "🔤", "Chữ cái"],
      ["Count", "/kaʊnt/", "🧮", "Tập đếm"],
      ["Dot", "/dɒt/", "🟣", "Chấm tròn"],
      ["Line", "/laɪn/", "➖", "Đường thẳng"],
      ["Pair", "/per/", "👯", "Một đôi"],
    ],
  },
  {
    topic: "Thế giới Động vật",
    englishTopic: "Animal Friends",
    iconEmoji: "🐶",
    themeColor: "sky",
    words: [
      ["Dog", "/dɒɡ/", "🐶", "Con chó"],
      ["Cat", "/kæt/", "🐱", "Con mèo"],
      ["Rabbit", "/ˈræb.ɪt/", "🐰", "Con thỏ"],
      ["Bird", "/bɜːrd/", "🐦", "Con chim"],
      ["Fish", "/fɪʃ/", "🐟", "Con cá"],
      ["Cow", "/kaʊ/", "🐮", "Con bò sữa"],
      ["Duck", "/dʌk/", "🦆", "Con vịt"],
      ["Pig", "/pɪɡ/", "🐷", "Con heo"],
      ["Sheep", "/ʃiːp/", "🐑", "Con cừu"],
      ["Chicken", "/ˈtʃɪk.ɪn/", "🐔", "Con gà"],
      ["Lion", "/ˈlaɪ.ən/", "🦁", "Sư tử"],
      ["Elephant", "/ˈel.ɪ.fənt/", "🐘", "Con voi"],
      ["Monkey", "/ˈmʌŋ.ki/", "🐵", "Con khỉ"],
      ["Bear", "/ber/", "🐻", "Con gấu"],
      ["Giraffe", "/dʒəˈræf/", "🦒", "Hươu cao cổ"],
    ],
  },
  {
    topic: "Trái cây & Món ngon",
    englishTopic: "Fruits and Treats",
    iconEmoji: "🍓",
    themeColor: "emerald",
    words: [
      ["Apple", "/ˈæp.əl/", "🍎", "Quả táo"],
      ["Banana", "/bəˈnæn.ə/", "🍌", "Quả chuối"],
      ["Orange", "/ˈɔːr.ɪndʒ/", "🍊", "Quả cam"],
      ["Grape", "/ɡreɪp/", "🍇", "Quả nho"],
      ["Mango", "/ˈmæŋ.ɡoʊ/", "🥭", "Quả xoài"],
      ["Pear", "/per/", "🍐", "Quả lê"],
      ["Peach", "/piːtʃ/", "🍑", "Quả đào"],
      ["Cherry", "/ˈtʃer.i/", "🍒", "Quả anh đào"],
      ["Melon", "/ˈmel.ən/", "🍈", "Quả dưa lưới"],
      ["Kiwi", "/ˈkiː.wiː/", "🥝", "Quả ki wi"],
      ["Milk", "/mɪlk/", "🥛", "Sữa tươi"],
      ["Bread", "/bred/", "🍞", "Bánh mì"],
      ["Egg", "/eɡ/", "🥚", "Quả trứng"],
      ["Cake", "/keɪk/", "🍰", "Bánh ngọt"],
      ["Cheese", "/tʃiːz/", "🧀", "Phô mai"],
    ],
  },
  {
    topic: "Rau củ vườn nhà",
    englishTopic: "Garden Vegetables",
    iconEmoji: "🥕",
    themeColor: "orange",
    words: [
      ["Carrot", "/ˈkær.ət/", "🥕", "Củ cà rốt"],
      ["Tomato", "/təˈmeɪ.toʊ/", "🍅", "Quả cà chua"],
      ["Potato", "/pəˈteɪ.toʊ/", "🥔", "Củ khoai tây"],
      ["Corn", "/kɔːrn/", "🌽", "Bắp ngô"],
      ["Broccoli", "/ˈbrɒk.əl.i/", "🥦", "Bông cải xanh"],
      ["Pea", "/piː/", "🫛", "Hạt đậu xanh"],
      ["Bean", "/biːn/", "🫘", "Hạt đậu"],
      ["Onion", "/ˈʌn.jən/", "🧅", "Củ hành"],
      ["Garlic", "/ˈɡɑːr.lɪk/", "🧄", "Củ tỏi"],
      ["Pumpkin", "/ˈpʌmp.kɪn/", "🎃", "Quả bí đỏ"],
      ["Pepper", "/ˈpep.ər/", "🫑", "Quả ớt chuông"],
      ["Mushroom", "/ˈmʌʃ.ruːm/", "🍄", "Cây nấm"],
      ["Leaf", "/liːf/", "🍃", "Chiếc lá xanh"],
      ["Seed", "/siːd/", "🌱", "Hạt giống nhỏ"],
      ["Soup", "/suːp/", "🥣", "Bát súp ấm"],
    ],
  },
  {
    topic: "Cơ thể & Gia đình",
    englishTopic: "Body and Family",
    iconEmoji: "👨‍👩‍👧",
    themeColor: "violet",
    words: [
      ["Eye", "/aɪ/", "👀", "Đôi mắt"],
      ["Ear", "/ɪr/", "👂", "Đôi tai"],
      ["Nose", "/noʊz/", "👃", "Chiếc mũi"],
      ["Mouth", "/maʊθ/", "👄", "Cái miệng"],
      ["Hand", "/hænd/", "✋", "Bàn tay"],
      ["Foot", "/fʊt/", "🦶", "Bàn chân"],
      ["Hair", "/her/", "💇", "Mái tóc"],
      ["Smile", "/smaɪl/", "😊", "Nụ cười"],
      ["Mom", "/mɑːm/", "👩‍🦱", "Mẹ yêu"],
      ["Dad", "/dæd/", "👨‍🦱", "Bố yêu"],
      ["Baby", "/ˈbeɪ.bi/", "👶", "Em bé"],
      ["Grandma", "/ˈɡræn.mɑː/", "👵", "Bà yêu"],
      ["Grandpa", "/ˈɡræn.pɑː/", "👴", "Ông yêu"],
      ["Hug", "/hʌɡ/", "🤗", "Cái ôm ấm"],
      ["Kiss", "/kɪs/", "😘", "Nụ hôn nhỏ"],
    ],
  },
  {
    topic: "Lễ phép & Cảm xúc",
    englishTopic: "Manners and Feelings",
    iconEmoji: "👋",
    themeColor: "rose",
    words: [
      ["Hello", "/həˈloʊ/", "👋", "Xin chào"],
      ["Goodbye", "/ˌɡʊdˈbaɪ/", "🙋", "Tạm biệt"],
      ["Please", "/pliːz/", "🙏", "Xin mời"],
      ["Thank you", "/ˈθæŋk juː/", "🎁", "Cảm ơn"],
      ["Sorry", "/ˈsɒr.i/", "🫶", "Xin lỗi"],
      ["Happy", "/ˈhæp.i/", "😄", "Vui vẻ"],
      ["Sad", "/sæd/", "😢", "Hơi buồn"],
      ["Sleepy", "/ˈsliː.pi/", "😴", "Buồn ngủ"],
      ["Hungry", "/ˈhʌŋ.ɡri/", "😋", "Đói bụng"],
      ["Calm", "/kɑːm/", "😌", "Êm dịu"],
      ["Laugh", "/læf/", "😆", "Cười vang"],
      ["Wave", "/weɪv/", "🤚", "Vẫy tay"],
      ["Clap", "/klæp/", "👏", "Vỗ tay"],
      ["Share", "/ʃer/", "🤝", "Chia sẻ"],
      ["Love", "/lʌv/", "💞", "Yêu thương"],
    ],
  },
  {
    topic: "Đồ chơi, Xe cộ & Thiên nhiên",
    englishTopic: "Toys Vehicles and Nature",
    iconEmoji: "🧸",
    themeColor: "sky",
    words: [
      ["Ball", "/bɔːl/", "🏐", "Quả bóng"],
      ["Doll", "/dɒl/", "🪆", "Búp bê"],
      ["Teddy bear", "/ˈted.i ber/", "🧸", "Gấu bông"],
      ["Robot", "/ˈroʊ.bɒt/", "🤖", "Người máy"],
      ["Kite", "/kaɪt/", "🪁", "Cánh diều"],
      ["Car", "/kɑːr/", "🚗", "Xe ô tô"],
      ["Bus", "/bʌs/", "🚎", "Xe buýt"],
      ["Bike", "/baɪk/", "🛴", "Xe đạp nhỏ"],
      ["Train", "/treɪn/", "🚂", "Tàu hỏa"],
      ["Plane", "/pleɪn/", "✈️", "Máy bay"],
      ["Sun", "/sʌn/", "🌞", "Ông mặt trời"],
      ["Moon", "/muːn/", "🌙", "Mặt trăng"],
      ["Cloud", "/klaʊd/", "☁️", "Đám mây"],
      ["Rain", "/reɪn/", "☔", "Cơn mưa"],
      ["Tree", "/triː/", "🌲", "Cái cây xanh"],
    ],
  },
  {
    topic: "Quần áo của bé",
    englishTopic: "My Little Clothes",
    iconEmoji: "👕",
    themeColor: "amber",
    words: [
      ["Hat", "/hæt/", "👒", "Chiếc mũ"],
      ["Cap", "/kæp/", "🧢", "Mũ lưỡi trai"],
      ["Shirt", "/ʃɜːrt/", "👕", "Chiếc áo"],
      ["Dress", "/dres/", "👗", "Chiếc váy"],
      ["Shorts", "/ʃɔːrts/", "🩳", "Quần đùi"],
      ["Socks", "/sɒks/", "🧦", "Đôi tất"],
      ["Shoe", "/ʃuː/", "👟", "Chiếc giày"],
      ["Boot", "/buːt/", "🥾", "Ủng đi mưa"],
      ["Coat", "/koʊt/", "🧥", "Áo khoác"],
      ["Scarf", "/skɑːrf/", "🧣", "Khăn quàng"],
      ["Glove", "/ɡlʌv/", "🧤", "Găng tay"],
      ["Ribbon", "/ˈrɪb.ən/", "🎀", "Chiếc nơ xinh"],
      ["Pocket", "/ˈpɒk.ɪt/", "👖", "Túi quần"],
      ["Button", "/ˈbʌt.ən/", "🔘", "Cúc áo nhỏ"],
      ["Bib", "/bɪb/", "👶", "Yếm ăn bé"],
    ],
  },
  {
    topic: "Ngôi nhà ấm áp",
    englishTopic: "My Cozy Home",
    iconEmoji: "🏠",
    themeColor: "emerald",
    words: [
      ["House", "/haʊs/", "🏠", "Ngôi nhà"],
      ["Door", "/dɔːr/", "🚪", "Cánh cửa"],
      ["Window", "/ˈwɪn.doʊ/", "🪟", "Cửa sổ"],
      ["Bed", "/bed/", "🛏️", "Chiếc giường"],
      ["Pillow", "/ˈpɪl.oʊ/", "🛌", "Chiếc gối êm"],
      ["Blanket", "/ˈblæŋ.kɪt/", "🧣", "Chiếc chăn ấm"],
      ["Chair", "/tʃer/", "💺", "Cái ghế"],
      ["Table", "/ˈteɪ.bəl/", "🍽️", "Cái bàn"],
      ["Cup", "/kʌp/", "☕", "Chiếc cốc"],
      ["Spoon", "/spuːn/", "🥄", "Cái thìa"],
      ["Bowl", "/boʊl/", "🥣", "Cái bát"],
      ["Soap", "/soʊp/", "🧼", "Cục xà phòng"],
      ["Towel", "/ˈtaʊ.əl/", "🧻", "Khăn mặt"],
      ["Lamp", "/læmp/", "💡", "Đèn ngủ"],
      ["Roof", "/ruːf/", "🏡", "Mái nhà"],
    ],
  },
  {
    topic: "Lớp Mầm non vui vẻ",
    englishTopic: "Happy Preschool",
    iconEmoji: "🏫",
    themeColor: "violet",
    words: [
      ["School", "/skuːl/", "🏫", "Trường mầm non"],
      ["Teacher", "/ˈtiː.tʃər/", "👩‍🏫", "Cô giáo hiền"],
      ["Friend", "/frend/", "🧑‍🤝‍🧑", "Bạn thân"],
      ["Book", "/bʊk/", "📘", "Quyển sách tranh"],
      ["Crayon", "/ˈkreɪ.ɒn/", "🖍️", "Bút sáp màu"],
      ["Paper", "/ˈpeɪ.pər/", "📄", "Tờ giấy trắng"],
      ["Glue", "/ɡluː/", "🧴", "Hồ dán"],
      ["Bell", "/bel/", "🔔", "Chuông báo giờ"],
      ["Slide", "/slaɪd/", "🛝", "Cầu trượt"],
      ["Swing", "/swɪŋ/", "🎡", "Xích đu"],
      ["Block", "/blɒk/", "🧱", "Khối xếp hình"],
      ["Puzzle", "/ˈpʌz.əl/", "🧩", "Trò ghép hình"],
      ["Song", "/sɒŋ/", "🎵", "Bài hát vui"],
      ["Nap", "/næp/", "😴", "Giấc ngủ trưa"],
      ["Bag", "/bæɡ/", "🎒", "Ba lô nhỏ"],
    ],
  },
  {
    topic: "Côn trùng & Hoa cỏ",
    englishTopic: "Bugs and Flowers",
    iconEmoji: "🦋",
    themeColor: "orange",
    words: [
      ["Bee", "/biː/", "🐝", "Con ong vàng"],
      ["Butterfly", "/ˈbʌt.ər.flaɪ/", "🦋", "Con bướm xinh"],
      ["Ant", "/ænt/", "🐜", "Con kiến nhỏ"],
      ["Ladybug", "/ˈleɪ.di.bʌɡ/", "🐞", "Bọ rùa đỏ"],
      ["Snail", "/sneɪl/", "🐌", "Ốc sên nhỏ"],
      ["Worm", "/wɜːrm/", "🪱", "Chú sâu nhỏ"],
      ["Spider", "/ˈspaɪ.dər/", "🕷️", "Chú nhện"],
      ["Flower", "/ˈflaʊ.ər/", "🌼", "Bông hoa tươi"],
      ["Rose", "/roʊz/", "🌹", "Hoa hồng"],
      ["Lotus", "/ˈloʊ.təs/", "🪷", "Hoa sen"],
      ["Grass", "/ɡræs/", "🌿", "Bãi cỏ xanh"],
      ["Honey", "/ˈhʌn.i/", "🍯", "Mật ong ngọt"],
      ["Nest", "/nest/", "🪺", "Tổ chim nhỏ"],
      ["Wing", "/wɪŋ/", "🪽", "Đôi cánh"],
      ["Garden", "/ˈɡɑːr.dən/", "🪴", "Khu vườn nhỏ"],
    ],
  },
  {
    topic: "Biển xanh & Cát trắng",
    englishTopic: "Sunny Beach Fun",
    iconEmoji: "🏖️",
    themeColor: "sky",
    words: [
      ["Sea", "/siː/", "🌊", "Biển xanh"],
      ["Sand", "/sænd/", "🏖️", "Bãi cát vàng"],
      ["Shell", "/ʃel/", "🐚", "Vỏ sò xinh"],
      ["Crab", "/kræb/", "🦀", "Con cua đỏ"],
      ["Whale", "/weɪl/", "🐳", "Cá voi xanh"],
      ["Dolphin", "/ˈdɒl.fɪn/", "🐬", "Cá heo vui"],
      ["Turtle", "/ˈtɜːr.təl/", "🐢", "Rùa biển"],
      ["Boat", "/boʊt/", "⛵", "Con thuyền nhỏ"],
      ["Wave", "/weɪv/", "🌊", "Con sóng biển"],
      ["Bucket", "/ˈbʌk.ɪt/", "🪣", "Xô xúc cát"],
      ["Swim", "/swɪm/", "🏊", "Bơi lội"],
      ["Island", "/ˈaɪ.lənd/", "🏝️", "Hòn đảo nhỏ"],
      ["Palm", "/pɑːm/", "🌴", "Cây dừa xanh"],
      ["Starfish", "/ˈstɑːr.fɪʃ/", "🪸", "Sao biển cam"],
      ["Float", "/floʊt/", "🛟", "Phao bơi"],
    ],
  },
  {
    topic: "Âm nhạc & Nhịp điệu",
    englishTopic: "Music and Rhythm",
    iconEmoji: "🎶",
    themeColor: "violet",
    words: [
      ["Drum", "/drʌm/", "🥁", "Cái trống"],
      ["Bell", "/bel/", "🔔", "Chuông nhỏ"],
      ["Piano", "/piˈæn.oʊ/", "🎹", "Đàn dương cầm"],
      ["Guitar", "/ɡɪˈtɑːr/", "🎸", "Đàn ghi ta"],
      ["Flute", "/fluːt/", "🪈", "Cây sáo"],
      ["Sing", "/sɪŋ/", "🎤", "Hát vang"],
      ["Dance", "/dæns/", "💃", "Nhảy múa"],
      ["Hum", "/hʌm/", "🎶", "Ngân nga"],
      ["Beat", "/biːt/", "🪘", "Nhịp trống"],
      ["Note", "/noʊt/", "🎼", "Nốt nhạc"],
      ["Horn", "/hɔːrn/", "🎺", "Kèn nhỏ"],
      ["Shake", "/ʃeɪk/", "🪇", "Lắc xúc xắc"],
      ["Jump", "/dʒʌmp/", "🦘", "Nhảy lên"],
      ["Spin", "/spɪn/", "🌀", "Xoay vòng"],
      ["Cheer", "/tʃɪr/", "🎉", "Hoan hô"],
    ],
  },
  {
    topic: "Thói quen tốt mỗi ngày",
    englishTopic: "Good Daily Habits",
    iconEmoji: "🪥",
    themeColor: "emerald",
    words: [
      ["Wash", "/wɒʃ/", "🧼", "Rửa tay sạch"],
      ["Brush", "/brʌʃ/", "🪥", "Đánh răng"],
      ["Eat", "/iːt/", "🍽️", "Ăn ngoan"],
      ["Drink", "/drɪŋk/", "🥤", "Uống nước"],
      ["Sleep", "/sliːp/", "😴", "Ngủ sớm"],
      ["Wake", "/weɪk/", "🐓", "Thức dậy"],
      ["Walk", "/wɔːk/", "🚶", "Đi bộ"],
      ["Run", "/rʌn/", "🏃", "Chạy vui"],
      ["Sit", "/sɪt/", "🪑", "Ngồi ngoan"],
      ["Stand", "/stænd/", "🧍", "Đứng thẳng"],
      ["Listen", "/ˈlɪs.ən/", "👂", "Lắng nghe"],
      ["Look", "/lʊk/", "👀", "Nhìn kỹ"],
      ["Help", "/help/", "🤝", "Giúp đỡ"],
      ["Tidy", "/ˈtaɪ.di/", "🧹", "Dọn gọn"],
      ["Smile", "/smaɪl/", "😁", "Cười tươi"],
    ],
  },
  {
    topic: "Đồ uống & Bữa phụ",
    englishTopic: "Drinks and Snacks",
    iconEmoji: "🧃",
    themeColor: "amber",
    words: [
      ["Water", "/ˈwɔː.tər/", "🥤", "Nước lọc mát"],
      ["Juice", "/dʒuːs/", "🧃", "Nước ép quả"],
      ["Yogurt", "/ˈjoʊ.ɡərt/", "🥣", "Sữa chua"],
      ["Cookie", "/ˈkʊk.i/", "🍪", "Bánh quy giòn"],
      ["Donut", "/ˈdoʊ.nʌt/", "🍩", "Bánh vòng ngọt"],
      ["Muffin", "/ˈmʌf.ɪn/", "🧁", "Bánh nướng nhỏ"],
      ["Nut", "/nʌt/", "🥜", "Hạt đậu phộng"],
      ["Honey", "/ˈhʌn.i/", "🍯", "Mật ong"],
      ["Jam", "/dʒæm/", "🍓", "Mứt dâu"],
      ["Rice", "/raɪs/", "🍚", "Cơm trắng"],
      ["Bun", "/bʌn/", "🥟", "Bánh bao mềm"],
      ["Pie", "/paɪ/", "🥧", "Bánh nướng táo"],
      ["Ice cream", "/ˈaɪs kriːm/", "🍦", "Kem mát lạnh"],
      ["Candy", "/ˈkæn.di/", "🍬", "Viên kẹo nhỏ"],
      ["Straw", "/strɔː/", "🧋", "Ống hút"],
    ],
  },
  {
    topic: "Thời tiết quanh bé",
    englishTopic: "Little Weather",
    iconEmoji: "⛅",
    themeColor: "sky",
    words: [
      ["Sunny", "/ˈsʌn.i/", "🌤️", "Trời nắng ấm"],
      ["Rainy", "/ˈreɪ.ni/", "🌧️", "Trời mưa rơi"],
      ["Windy", "/ˈwɪn.di/", "💨", "Trời gió mát"],
      ["Cloudy", "/ˈklaʊ.di/", "🌥️", "Trời nhiều mây"],
      ["Snowy", "/ˈsnoʊ.i/", "🌨️", "Trời có tuyết"],
      ["Rainbow", "/ˈreɪn.boʊ/", "🌈", "Cầu vồng đẹp"],
      ["Hot", "/hɒt/", "🥵", "Nóng bức"],
      ["Cold", "/koʊld/", "🥶", "Lạnh giá"],
      ["Warm", "/wɔːrm/", "☀️", "Ấm áp"],
      ["Cool", "/kuːl/", "🍃", "Mát mẻ"],
      ["Drop", "/drɒp/", "💧", "Giọt mưa nhỏ"],
      ["Sky", "/skaɪ/", "🌌", "Bầu trời cao"],
      ["Star", "/stɑːr/", "🌟", "Ngôi sao đêm"],
      ["Breeze", "/briːz/", "🌬️", "Làn gió nhẹ"],
      ["Umbrella", "/ʌmˈbrel.ə/", "☂️", "Chiếc ô xinh"],
    ],
  },
  {
    topic: "Công viên & Sân chơi",
    englishTopic: "Playground Park",
    iconEmoji: "🎠",
    themeColor: "emerald",
    words: [
      ["Park", "/pɑːrk/", "⛲", "Công viên xanh"],
      ["Bench", "/bentʃ/", "🪑", "Ghế đá"],
      ["Path", "/pæθ/", "🛤️", "Lối đi nhỏ"],
      ["Pond", "/pɒnd/", "🏞️", "Ao nước trong"],
      ["Bridge", "/brɪdʒ/", "🌉", "Cây cầu nhỏ"],
      ["Gate", "/ɡeɪt/", "⛩️", "Cổng công viên"],
      ["Balloon", "/bəˈluːn/", "🎈", "Quả bóng bay"],
      ["Bubble", "/ˈbʌb.əl/", "🫧", "Bong bóng xà phòng"],
      ["Pinwheel", "/ˈpɪn.wiːl/", "🪁", "Chong chóng gió"],
      ["Scooter", "/ˈskuː.tər/", "🛴", "Xe trượt nhỏ"],
      ["Rope", "/roʊp/", "🪢", "Dây nhảy"],
      ["Hoop", "/huːp/", "⭕", "Vòng lắc"],
      ["Picnic", "/ˈpɪk.nɪk/", "🧺", "Chuyến dã ngoại"],
      ["Mat", "/mæt/", "🧶", "Tấm thảm cỏ"],
      ["Basket", "/ˈbæs.kɪt/", "🧺", "Chiếc giỏ mây"],
    ],
  },
  {
    topic: "Ngày lễ & Sinh nhật",
    englishTopic: "Birthdays and Holidays",
    iconEmoji: "🎂",
    themeColor: "rose",
    words: [
      ["Birthday", "/ˈbɜːrθ.deɪ/", "🎂", "Ngày sinh nhật"],
      ["Candle", "/ˈkæn.dəl/", "🕯️", "Ngọn nến nhỏ"],
      ["Gift", "/ɡɪft/", "🎁", "Hộp quà xinh"],
      ["Card", "/kɑːrd/", "💌", "Tấm thiệp chúc"],
      ["Crown", "/kraʊn/", "👑", "Vương miện nhỏ"],
      ["Party", "/ˈpɑːr.ti/", "🥳", "Bữa tiệc vui"],
      ["Lantern", "/ˈlæn.tərn/", "🏮", "Đèn lồng đỏ"],
      ["Mask", "/mæsk/", "🎭", "Mặt nạ vui"],
      ["Ribbon", "/ˈrɪb.ən/", "🎀", "Dải ruy băng"],
      ["Flag", "/flæɡ/", "🚩", "Lá cờ nhỏ"],
      ["Wish", "/wɪʃ/", "🌠", "Điều ước đẹp"],
      ["Song", "/sɒŋ/", "🎶", "Bài hát chúc"],
      ["Firework", "/ˈfaɪər.wɜːrk/", "🎆", "Pháo hoa sáng"],
      ["Tet", "/tet/", "🧧", "Ngày Tết vui"],
      ["Flower", "/ˈflaʊ.ər/", "🌺", "Hoa ngày lễ"],
    ],
  },
  {
    topic: "Vũ trụ & Giấc mơ bé",
    englishTopic: "Little Space Dreams",
    iconEmoji: "🚀",
    themeColor: "violet",
    words: [
      ["Rocket", "/ˈrɒk.ɪt/", "🚀", "Tên lửa bay"],
      ["Planet", "/ˈplæn.ɪt/", "🪐", "Hành tinh tròn"],
      ["Earth", "/ɜːrθ/", "🌍", "Trái Đất xanh"],
      ["Mars", "/mɑːrz/", "🔴", "Sao Hỏa đỏ"],
      ["Comet", "/ˈkɒm.ɪt/", "☄️", "Sao chổi sáng"],
      ["Alien", "/ˈeɪ.li.ən/", "👽", "Bạn ngoài hành tinh"],
      ["Spaceship", "/ˈspeɪs.ʃɪp/", "🛸", "Tàu vũ trụ"],
      ["Helmet", "/ˈhel.mət/", "🪖", "Mũ phi hành gia"],
      ["Night", "/naɪt/", "🌃", "Bầu trời đêm"],
      ["Dream", "/driːm/", "💭", "Giấc mơ đẹp"],
      ["Light", "/laɪt/", "✨", "Ánh sáng lấp lánh"],
      ["Shine", "/ʃaɪn/", "🌟", "Tỏa sáng"],
      ["Fly", "/flaɪ/", "🛫", "Bay cao lên"],
      ["High", "/haɪ/", "⬆️", "Trên cao"],
      ["Far", "/fɑːr/", "🔭", "Xa tít tắp"],
    ],
  },
];

const PRIMARY12_BANKS: readonly TopicBank[] = [
  {
    topic: "Gia đình & Ngôi nhà",
    englishTopic: "Family and Home",
    iconEmoji: "🏡",
    themeColor: "sky",
    words: [
      ["Mother", "/ˈmʌð.ər/", "👩‍💼", "Mẹ"],
      ["Father", "/ˈfɑː.ðər/", "👨‍💼", "Bố"],
      ["Sister", "/ˈsɪs.tər/", "👧", "Chị gái và Em gái"],
      ["Brother", "/ˈbrʌð.ər/", "👦", "Anh trai và Em trai"],
      ["Grandmother", "/ˈɡræn.mʌð.ər/", "🧓", "Bà"],
      ["Grandfather", "/ˈɡræn.fɑː.ðər/", "👴", "Ông"],
      ["Uncle", "/ˈʌŋ.kəl/", "👨", "Chú và Bác trai"],
      ["Aunt", "/ænt/", "👩", "Cô và Dì"],
      ["Cousin", "/ˈkʌz.ən/", "🧒", "Anh chị em họ"],
      ["Living room", "/ˈlɪv.ɪŋ ruːm/", "🛋️", "Phòng khách"],
      ["Bedroom", "/ˈbed.ruːm/", "🛌", "Phòng ngủ"],
      ["Kitchen", "/ˈkɪtʃ.ən/", "🍳", "Nhà bếp"],
      ["Bathroom", "/ˈbæθ.ruːm/", "🛁", "Phòng tắm"],
      ["Garden", "/ˈɡɑːr.dən/", "🪴", "Khu vườn"],
      ["Balcony", "/ˈbæl.kə.ni/", "🏙️", "Ban công"],
    ],
  },
  {
    topic: "Trường học & Lớp học",
    englishTopic: "School and Classroom",
    iconEmoji: "🎒",
    themeColor: "amber",
    words: [
      ["Book", "/bʊk/", "📘", "Quyển sách"],
      ["Pencil", "/ˈpen.səl/", "✏️", "Bút chì"],
      ["Ruler", "/ˈruː.lər/", "📏", "Thước kẻ"],
      ["Eraser", "/ɪˈreɪ.zər/", "🧽", "Cục tẩy"],
      ["School bag", "/skuːl bæɡ/", "🎒", "Cặp sách"],
      ["Teacher", "/ˈtiː.tʃər/", "👩‍🏫", "Thầy cô giáo"],
      ["Student", "/ˈstuː.dənt/", "🧑‍🎓", "Học sinh"],
      ["Board", "/bɔːrd/", "📋", "Bảng lớp"],
      ["Desk", "/desk/", "🖥️", "Bàn học"],
      ["Classroom", "/ˈklæs.ruːm/", "🏫", "Phòng học"],
      ["Notebook", "/ˈnoʊt.bʊk/", "📓", "Quyển vở"],
      ["Pen", "/pen/", "🖊️", "Bút mực"],
      ["Chalk", "/tʃɔːk/", "🖍️", "Viên phấn"],
      ["Clock", "/klɒk/", "⏰", "Đồng hồ lớp"],
      ["Library", "/ˈlaɪ.brer.i/", "🏛️", "Thư viện trường"],
    ],
  },
  {
    topic: "Số đếm & Thời gian",
    englishTopic: "Numbers and Time",
    iconEmoji: "🔟",
    themeColor: "emerald",
    words: [
      ["Six", "/sɪks/", "6️⃣", "Số sáu"],
      ["Seven", "/ˈsev.ən/", "7️⃣", "Số bảy"],
      ["Eight", "/eɪt/", "8️⃣", "Số tám"],
      ["Nine", "/naɪn/", "9️⃣", "Số chín"],
      ["Ten", "/ten/", "🔟", "Số mười"],
      ["Eleven", "/ɪˈlev.ən/", "1️⃣1️⃣", "Số mười một"],
      ["Twelve", "/twelv/", "1️⃣2️⃣", "Số mười hai"],
      ["Thirteen", "/ˌθɜːrˈtiːn/", "1️⃣3️⃣", "Số mười ba"],
      ["Fourteen", "/ˌfɔːrˈtiːn/", "1️⃣4️⃣", "Số mười bốn"],
      ["Fifteen", "/ˌfɪfˈtiːn/", "1️⃣5️⃣", "Số mười lăm"],
      ["Monday", "/ˈmʌn.deɪ/", "📅", "Thứ Hai"],
      ["Tuesday", "/ˈtuːz.deɪ/", "🗓️", "Thứ Ba"],
      ["Wednesday", "/ˈwenz.deɪ/", "📆", "Thứ Tư"],
      ["Friday", "/ˈfraɪ.deɪ/", "🗒️", "Thứ Sáu"],
      ["Sunday", "/ˈsʌn.deɪ/", "🌅", "Chủ Nhật"],
    ],
  },
  {
    topic: "Trang phục & Đồ ăn",
    englishTopic: "Clothes and Food",
    iconEmoji: "👕",
    themeColor: "rose",
    words: [
      ["Shirt", "/ʃɜːrt/", "👕", "Áo sơ mi"],
      ["Dress", "/dres/", "👗", "Chiếc váy"],
      ["Hat", "/hæt/", "👒", "Chiếc mũ"],
      ["Shoes", "/ʃuːz/", "👟", "Đôi giày"],
      ["Coat", "/koʊt/", "🧥", "Áo khoác"],
      ["Jeans", "/dʒiːnz/", "👖", "Quần bò"],
      ["Skirt", "/skɜːrt/", "👘", "Chân váy"],
      ["Sweater", "/ˈswet.ər/", "🧶", "Áo len ấm"],
      ["Rice", "/raɪs/", "🍚", "Cơm trắng"],
      ["Noodles", "/ˈnuː.dəlz/", "🍜", "Mì và Phở"],
      ["Chicken", "/ˈtʃɪk.ɪn/", "🍗", "Thịt gà"],
      ["Juice", "/dʒuːs/", "🧃", "Nước ép"],
      ["Ice cream", "/ˈaɪs kriːm/", "🍦", "Kem mát lạnh"],
      ["Sandwich", "/ˈsæn.wɪtʃ/", "🥪", "Bánh mì kẹp"],
      ["Salad", "/ˈsæl.əd/", "🥗", "Rau trộn tươi"],
    ],
  },
  {
    topic: "Thiên nhiên & Đời sống",
    englishTopic: "Nature and Life",
    iconEmoji: "🐬",
    themeColor: "violet",
    words: [
      ["Whale", "/weɪl/", "🐳", "Cá voi"],
      ["Dolphin", "/ˈdɒl.fɪn/", "🐬", "Cá heo"],
      ["Turtle", "/ˈtɜːr.təl/", "🐢", "Rùa biển"],
      ["Crab", "/kræb/", "🦀", "Con cua"],
      ["Starfish", "/ˈstɑːr.fɪʃ/", "🪸", "Sao biển"],
      ["Bicycle", "/ˈbaɪ.sɪ.kəl/", "🚲", "Xe đạp"],
      ["Motorbike", "/ˈmoʊ.tər.baɪk/", "🛵", "Xe máy"],
      ["School bus", "/skuːl bʌs/", "🚌", "Xe buýt trường học"],
      ["Taxi", "/ˈtæk.si/", "🚕", "Xe tắc xi"],
      ["Boat", "/boʊt/", "⛵", "Con thuyền"],
      ["Piano", "/piˈæn.oʊ/", "🎹", "Đàn dương cầm"],
      ["Guitar", "/ɡɪˈtɑːr/", "🎸", "Đàn ghi ta"],
      ["Drum", "/drʌm/", "🥁", "Cái trống"],
      ["Violin", "/ˌvaɪ.əˈlɪn/", "🎻", "Đàn vĩ cầm"],
      ["Flute", "/fluːt/", "🪈", "Cây sáo"],
    ],
  },
  {
    topic: "Đồ đạc trong nhà",
    englishTopic: "Home Furniture",
    iconEmoji: "🛋️",
    themeColor: "orange",
    words: [
      ["Table", "/ˈteɪ.bəl/", "🍽️", "Cái bàn"],
      ["Chair", "/tʃer/", "💺", "Cái ghế"],
      ["Bed", "/bed/", "🛏️", "Cái giường"],
      ["Lamp", "/læmp/", "💡", "Đèn học"],
      ["Sofa", "/ˈsoʊ.fə/", "🛋️", "Ghế trường kỷ"],
      ["Mirror", "/ˈmɪr.ər/", "🪞", "Chiếc gương"],
      ["Shelf", "/ʃelf/", "🗄️", "Kệ sách"],
      ["Carpet", "/ˈkɑːr.pɪt/", "🧶", "Tấm thảm"],
      ["Curtain", "/ˈkɜːr.tən/", "🪟", "Rèm cửa"],
      ["Fan", "/fæn/", "🌀", "Chiếc quạt"],
      ["Fridge", "/frɪdʒ/", "🧊", "Tủ lạnh"],
      ["Stove", "/stoʊv/", "🔥", "Bếp nấu"],
      ["Sink", "/sɪŋk/", "🚰", "Bồn rửa"],
      ["Key", "/kiː/", "🔑", "Chìa khóa"],
      ["Vase", "/veɪs/", "🏺", "Bình hoa"],
    ],
  },
  {
    topic: "Hoạt động hàng ngày",
    englishTopic: "Daily Actions",
    iconEmoji: "🏃",
    themeColor: "sky",
    words: [
      ["Run", "/rʌn/", "🏃", "Chạy nhanh"],
      ["Jump", "/dʒʌmp/", "🦘", "Nhảy cao"],
      ["Sing", "/sɪŋ/", "🎤", "Ca hát"],
      ["Dance", "/dæns/", "💃", "Nhảy múa"],
      ["Draw", "/drɔː/", "🖍️", "Vẽ tranh"],
      ["Read", "/riːd/", "📖", "Đọc sách"],
      ["Write", "/raɪt/", "✍️", "Viết bài"],
      ["Speak", "/spiːk/", "🗣️", "Nói chuyện"],
      ["Listen", "/ˈlɪs.ən/", "🎧", "Lắng nghe"],
      ["Play", "/pleɪ/", "🎮", "Vui chơi"],
      ["Swim", "/swɪm/", "🏊", "Bơi lội"],
      ["Climb", "/klaɪm/", "🧗", "Leo trèo"],
      ["Cook", "/kʊk/", "🍳", "Nấu ăn"],
      ["Clean", "/kliːn/", "🧹", "Dọn dẹp"],
      ["Sleep", "/sliːp/", "😴", "Ngủ ngon"],
    ],
  },
  {
    topic: "Thời tiết & Bốn mùa",
    englishTopic: "Weather and Seasons",
    iconEmoji: "⛅",
    themeColor: "amber",
    words: [
      ["Sunny", "/ˈsʌn.i/", "🌤️", "Trời nắng"],
      ["Rainy", "/ˈreɪ.ni/", "🌧️", "Trời mưa"],
      ["Windy", "/ˈwɪn.di/", "💨", "Trời có gió"],
      ["Cloudy", "/ˈklaʊ.di/", "🌥️", "Trời nhiều mây"],
      ["Snowy", "/ˈsnoʊ.i/", "🌨️", "Trời có tuyết"],
      ["Spring", "/sprɪŋ/", "🌷", "Mùa xuân"],
      ["Summer", "/ˈsʌm.ər/", "🏖️", "Mùa hè"],
      ["Autumn", "/ˈɔː.təm/", "🍂", "Mùa thu"],
      ["Winter", "/ˈwɪn.tər/", "⛄", "Mùa đông"],
      ["Storm", "/stɔːrm/", "⛈️", "Cơn giông"],
      ["Fog", "/fɒɡ/", "🌫️", "Sương mù"],
      ["Ice", "/aɪs/", "🧊", "Nước đá"],
      ["Rainbow", "/ˈreɪn.boʊ/", "🌈", "Cầu vồng"],
      ["Warm", "/wɔːrm/", "🌞", "Ấm áp"],
      ["Chilly", "/ˈtʃɪl.i/", "🧣", "Se lạnh"],
    ],
  },
  {
    topic: "Động vật trang trại & Rừng",
    englishTopic: "Farm and Forest Animals",
    iconEmoji: "🐮",
    themeColor: "emerald",
    words: [
      ["Horse", "/hɔːrs/", "🐴", "Con ngựa"],
      ["Goat", "/ɡoʊt/", "🐐", "Con dê"],
      ["Rooster", "/ˈruː.stər/", "🐓", "Gà trống"],
      ["Goose", "/ɡuːs/", "🪿", "Con ngỗng"],
      ["Donkey", "/ˈdɒŋ.ki/", "🫏", "Con lừa"],
      ["Deer", "/dɪr/", "🦌", "Con hươu"],
      ["Fox", "/fɒks/", "🦊", "Con cáo"],
      ["Owl", "/aʊl/", "🦉", "Chim cú mèo"],
      ["Squirrel", "/ˈskwɜːr.əl/", "🐿️", "Con sóc"],
      ["Tiger", "/ˈtaɪ.ɡər/", "🐯", "Con hổ"],
      ["Zebra", "/ˈziː.brə/", "🦓", "Ngựa vằn"],
      ["Panda", "/ˈpæn.də/", "🐼", "Gấu trúc"],
      ["Koala", "/koʊˈɑː.lə/", "🐨", "Gấu túi"],
      ["Kangaroo", "/ˌkæŋ.ɡəˈruː/", "🦘", "Chuột túi"],
      ["Wolf", "/wʊlf/", "🐺", "Chó sói"],
    ],
  },
  {
    topic: "Sức khỏe & Cơ thể",
    englishTopic: "Body and Health",
    iconEmoji: "🩺",
    themeColor: "rose",
    words: [
      ["Head", "/hed/", "🗣️", "Cái đầu"],
      ["Face", "/feɪs/", "😊", "Khuôn mặt"],
      ["Shoulder", "/ˈʃoʊl.dər/", "🤷", "Bờ vai"],
      ["Arm", "/ɑːrm/", "💪", "Cánh tay"],
      ["Finger", "/ˈfɪŋ.ɡər/", "☝️", "Ngón tay"],
      ["Leg", "/leɡ/", "🦵", "Đôi chân"],
      ["Knee", "/niː/", "🦿", "Đầu gối"],
      ["Tooth", "/tuːθ/", "🦷", "Chiếc răng"],
      ["Heart", "/hɑːrt/", "❤️", "Trái tim"],
      ["Back", "/bæk/", "🧍", "Tấm lưng"],
      ["Strong", "/strɒŋ/", "🏋️", "Khỏe mạnh"],
      ["Fever", "/ˈfiː.vər/", "🤒", "Cơn sốt"],
      ["Rest", "/rest/", "😌", "Nghỉ ngơi"],
      ["Doctor", "/ˈdɒk.tər/", "👩‍⚕️", "Bác sĩ"],
      ["Nurse", "/nɜːrs/", "🧑‍⚕️", "Cô y tá"],
    ],
  },
  {
    topic: "Cửa hàng & Khu phố",
    englishTopic: "Shops in Town",
    iconEmoji: "🏪",
    themeColor: "violet",
    words: [
      ["Shop", "/ʃɒp/", "🏪", "Cửa hàng"],
      ["Bakery", "/ˈbeɪ.kər.i/", "🥐", "Tiệm bánh mì"],
      ["Bookshop", "/ˈbʊk.ʃɒp/", "📚", "Hiệu sách"],
      ["Market", "/ˈmɑːr.kɪt/", "🧺", "Khu chợ"],
      ["Toy shop", "/tɔɪ ʃɒp/", "🧸", "Cửa hàng đồ chơi"],
      ["Street", "/striːt/", "🛣️", "Con phố"],
      ["Corner", "/ˈkɔːr.nər/", "📍", "Góc đường"],
      ["Crosswalk", "/ˈkrɒs.wɔːk/", "🚸", "Vạch sang đường"],
      ["Traffic light", "/ˈtræf.ɪk laɪt/", "🚦", "Đèn giao thông"],
      ["Post office", "/poʊst ˈɒf.ɪs/", "📮", "Bưu điện"],
      ["Cinema", "/ˈsɪn.ə.mə/", "🎬", "Rạp chiếu phim"],
      ["Zoo", "/zuː/", "🦁", "Sở thú"],
      ["Bank", "/bæŋk/", "🏦", "Ngân hàng"],
      ["Cafe", "/kæfˈeɪ/", "☕", "Quán nước"],
      ["Square", "/skwer/", "🏛️", "Quảng trường"],
    ],
  },
  {
    topic: "Nghề nghiệp quanh em",
    englishTopic: "Jobs Around Me",
    iconEmoji: "👷",
    themeColor: "orange",
    words: [
      ["Farmer", "/ˈfɑːr.mər/", "👩‍🌾", "Bác nông dân"],
      ["Baker", "/ˈbeɪ.kər/", "🧑‍🍳", "Thợ làm bánh"],
      ["Driver", "/ˈdraɪ.vər/", "🚌", "Bác tài xế"],
      ["Firefighter", "/ˈfaɪər.faɪ.tər/", "👩‍🚒", "Lính cứu hỏa"],
      ["Police", "/pəˈliːs/", "👮", "Chú công an"],
      ["Singer", "/ˈsɪŋ.ər/", "🎤", "Ca sĩ"],
      ["Painter", "/ˈpeɪn.tər/", "🎨", "Họa sĩ"],
      ["Builder", "/ˈbɪl.dər/", "👷", "Thợ xây dựng"],
      ["Dentist", "/ˈden.tɪst/", "🦷", "Nha sĩ"],
      ["Postman", "/ˈpoʊst.mən/", "📬", "Chú đưa thư"],
      ["Tailor", "/ˈteɪ.lər/", "🧵", "Thợ may"],
      ["Vet", "/vet/", "🐾", "Bác sĩ thú y"],
      ["Gardener", "/ˈɡɑːr.dən.ər/", "🌻", "Người làm vườn"],
      ["Sailor", "/ˈseɪ.lər/", "⚓", "Thủy thủ"],
      ["Guard", "/ɡɑːrd/", "🛡️", "Chú bảo vệ"],
    ],
  },
  {
    topic: "Thể thao & Trò chơi",
    englishTopic: "Sports and Games",
    iconEmoji: "⚽",
    themeColor: "sky",
    words: [
      ["Soccer", "/ˈsɒk.ər/", "⚽", "Bóng đá"],
      ["Swim", "/swɪm/", "🏊", "Bơi lội"],
      ["Skate", "/skeɪt/", "🛼", "Trượt pa tanh"],
      ["Skip", "/skɪp/", "🪢", "Nhảy dây"],
      ["Catch", "/kætʃ/", "🧤", "Bắt bóng"],
      ["Kick", "/kɪk/", "👟", "Đá bóng"],
      ["Throw", "/θroʊ/", "⚾", "Ném bóng"],
      ["Race", "/reɪs/", "🏁", "Chạy đua"],
      ["Team", "/tiːm/", "🤝", "Đội chơi"],
      ["Goal", "/ɡoʊl/", "🥅", "Khung thành"],
      ["Medal", "/ˈmed.əl/", "🏅", "Huy chương"],
      ["Trophy", "/ˈtroʊ.fi/", "🏆", "Chiếc cúp vàng"],
      ["Whistle", "/ˈwɪs.əl/", "📯", "Chiếc còi"],
      ["Score", "/skɔːr/", "🔢", "Điểm số"],
      ["Win", "/wɪn/", "🎉", "Chiến thắng"],
    ],
  },
  {
    topic: "Trái cây & Rau quả",
    englishTopic: "Fruits and Veggies",
    iconEmoji: "🍉",
    themeColor: "emerald",
    words: [
      ["Watermelon", "/ˈwɔː.tər.mel.ən/", "🍉", "Dưa hấu"],
      ["Pineapple", "/ˈpaɪn.æp.əl/", "🍍", "Quả dứa"],
      ["Strawberry", "/ˈstrɔː.ber.i/", "🍓", "Quả dâu tây"],
      ["Coconut", "/ˈkoʊ.kə.nʌt/", "🥥", "Quả dừa"],
      ["Lemon", "/ˈlem.ən/", "🍋", "Quả chanh vàng"],
      ["Plum", "/plʌm/", "🫐", "Quả mận"],
      ["Cucumber", "/ˈkjuː.kʌm.bər/", "🥒", "Dưa chuột"],
      ["Cabbage", "/ˈkæb.ɪdʒ/", "🥬", "Bắp cải"],
      ["Spinach", "/ˈspɪn.ɪtʃ/", "🌿", "Rau chân vịt"],
      ["Eggplant", "/ˈeɡ.plænt/", "🍆", "Cà tím"],
      ["Radish", "/ˈræd.ɪʃ/", "🥕", "Củ cải"],
      ["Sweet potato", "/swiːt pəˈteɪ.toʊ/", "🍠", "Khoai lang"],
      ["Avocado", "/ˌæv.əˈkɑː.doʊ/", "🥑", "Quả bơ"],
      ["Papaya", "/pəˈpaɪ.ə/", "🥭", "Quả đu đủ"],
      ["Ginger", "/ˈdʒɪn.dʒər/", "🫚", "Củ gừng"],
    ],
  },
  {
    topic: "Vị trí & Hướng đi",
    englishTopic: "Places and Directions",
    iconEmoji: "🧭",
    themeColor: "amber",
    words: [
      ["Left", "/left/", "⬅️", "Bên trái"],
      ["Right", "/raɪt/", "➡️", "Bên phải"],
      ["Up", "/ʌp/", "⬆️", "Phía trên"],
      ["Down", "/daʊn/", "⬇️", "Phía dưới"],
      ["Inside", "/ɪnˈsaɪd/", "📥", "Ở bên trong"],
      ["Outside", "/ˌaʊtˈsaɪd/", "📤", "Ở bên ngoài"],
      ["Near", "/nɪr/", "📍", "Ở gần đây"],
      ["Far", "/fɑːr/", "🔭", "Ở đằng xa"],
      ["Front", "/frʌnt/", "⏩", "Phía trước"],
      ["Behind", "/bɪˈhaɪnd/", "⏪", "Phía sau"],
      ["Between", "/bɪˈtwiːn/", "↔️", "Ở giữa"],
      ["Next to", "/nekst tuː/", "🫂", "Ngay bên cạnh"],
      ["Under", "/ˈʌn.dər/", "🔽", "Ở bên dưới"],
      ["Above", "/əˈbʌv/", "🔼", "Ở phía trên"],
      ["Map", "/mæp/", "🗺️", "Tấm bản đồ"],
    ],
  },
  {
    topic: "Từ trái nghĩa vui",
    englishTopic: "Fun Opposites",
    iconEmoji: "⚖️",
    themeColor: "violet",
    words: [
      ["Big", "/bɪɡ/", "🐘", "To lớn"],
      ["Small", "/smɔːl/", "🐭", "Nhỏ bé"],
      ["Tall", "/tɔːl/", "🦒", "Cao lớn"],
      ["Short", "/ʃɔːrt/", "🐣", "Thấp nhỏ"],
      ["Fast", "/fæst/", "🐆", "Nhanh nhẹn"],
      ["Slow", "/sloʊ/", "🐌", "Chậm rãi"],
      ["Open", "/ˈoʊ.pən/", "📖", "Mở ra"],
      ["Close", "/kloʊz/", "📕", "Đóng lại"],
      ["Day", "/deɪ/", "☀️", "Ban ngày"],
      ["Night", "/naɪt/", "🌙", "Ban đêm"],
      ["Full", "/fʊl/", "🧺", "Đầy ắp"],
      ["Empty", "/ˈemp.ti/", "🫙", "Trống rỗng"],
      ["Heavy", "/ˈhev.i/", "🪨", "Nặng trĩu"],
      ["Light", "/laɪt/", "🪶", "Nhẹ tênh"],
      ["Loud", "/laʊd/", "📢", "Âm thanh to"],
    ],
  },
  {
    topic: "Thủ công & Sáng tạo",
    englishTopic: "Arts and Crafts",
    iconEmoji: "🎨",
    themeColor: "rose",
    words: [
      ["Brush", "/brʌʃ/", "🖌️", "Cọ vẽ"],
      ["Paint", "/peɪnt/", "🎨", "Màu nước"],
      ["Scissors", "/ˈsɪz.ərz/", "✂️", "Cái kéo"],
      ["Tape", "/teɪp/", "🩹", "Băng dính"],
      ["String", "/strɪŋ/", "🧵", "Sợi chỉ màu"],
      ["Bead", "/biːd/", "📿", "Hạt cườm"],
      ["Clay", "/kleɪ/", "🏺", "Đất nặn"],
      ["Fold", "/foʊld/", "🦢", "Gấp giấy"],
      ["Cut", "/kʌt/", "✂️", "Cắt hình"],
      ["Sticker", "/ˈstɪk.ər/", "🏷️", "Hình dán"],
      ["Stamp", "/stæmp/", "🔖", "Con dấu vui"],
      ["Frame", "/freɪm/", "🖼️", "Khung tranh"],
      ["Poster", "/ˈpoʊ.stər/", "🪧", "Tờ tranh lớn"],
      ["Glitter", "/ˈɡlɪt.ər/", "✨", "Kim tuyến"],
      ["Craft", "/kræft/", "🪄", "Đồ thủ công"],
    ],
  },
  {
    topic: "Truyện cổ tích & Ước mơ",
    englishTopic: "Fairy Tales",
    iconEmoji: "🏰",
    themeColor: "orange",
    words: [
      ["Castle", "/ˈkæs.əl/", "🏰", "Lâu đài"],
      ["King", "/kɪŋ/", "🤴", "Nhà vua"],
      ["Queen", "/kwiːn/", "👸", "Nữ hoàng"],
      ["Prince", "/prɪns/", "👑", "Hoàng tử"],
      ["Fairy", "/ˈfer.i/", "🧚", "Cô tiên nhỏ"],
      ["Dragon", "/ˈdræɡ.ən/", "🐉", "Chú rồng"],
      ["Magic", "/ˈmædʒ.ɪk/", "🪄", "Phép màu"],
      ["Wand", "/wɒnd/", "✨", "Đũa thần"],
      ["Crown", "/kraʊn/", "👑", "Vương miện"],
      ["Forest", "/ˈfɒr.ɪst/", "🌲", "Khu rừng sâu"],
      ["Bridge", "/brɪdʒ/", "🌉", "Cây cầu gỗ"],
      ["Treasure", "/ˈtreʒ.ər/", "💎", "Kho báu"],
      ["Hero", "/ˈhɪr.oʊ/", "🦸", "Người hùng"],
      ["Giant", "/ˈdʒaɪ.ənt/", "🗿", "Người khổng lồ"],
      ["Story", "/ˈstɔːr.i/", "📜", "Câu chuyện hay"],
    ],
  },
  {
    topic: "Lễ hội Việt Nam & Thế giới",
    englishTopic: "Joyful Festivals",
    iconEmoji: "🏮",
    themeColor: "rose",
    words: [
      ["Lantern", "/ˈlæn.tərn/", "🏮", "Đèn lồng"],
      ["Mooncake", "/ˈmuːn.keɪk/", "🥮", "Bánh trung thu"],
      ["Lion dance", "/ˈlaɪ.ən dæns/", "🦁", "Múa lân"],
      ["Blossom", "/ˈblɒs.əm/", "🌸", "Hoa đào nở"],
      ["Envelope", "/ˈen.və.loʊp/", "🧧", "Bao lì xì"],
      ["Fireworks", "/ˈfaɪər.wɜːrks/", "🎆", "Pháo hoa"],
      ["Parade", "/pəˈreɪd/", "🎺", "Đoàn diễu hành"],
      ["Gift", "/ɡɪft/", "🎁", "Món quà"],
      ["Tree", "/triː/", "🎄", "Cây thông Noel"],
      ["Bell", "/bel/", "🔔", "Chuông lễ hội"],
      ["Star", "/stɑːr/", "🌟", "Ngôi sao sáng"],
      ["Drum", "/drʌm/", "🥁", "Tiếng trống hội"],
      ["Smile", "/smaɪl/", "😊", "Nụ cười rạng rỡ"],
      ["Family", "/ˈfæm.əl.i/", "👨‍👩‍👧‍👦", "Sum họp gia đình"],
      ["Cheer", "/tʃɪr/", "🎊", "Chúc mừng"],
    ],
  },
  {
    topic: "Ôn tập chuẩn Starters",
    englishTopic: "Starters Practice",
    iconEmoji: "🏆",
    themeColor: "emerald",
    words: [
      ["Answer", "/ˈæn.sər/", "✅", "Câu trả lời"],
      ["Question", "/ˈkwes.tʃən/", "❓", "Câu hỏi"],
      ["Letter", "/ˈlet.ər/", "🔤", "Chữ cái"],
      ["Word", "/wɜːrd/", "💬", "Từ vựng"],
      ["Sentence", "/ˈsen.təns/", "📝", "Câu hoàn chỉnh"],
      ["Picture", "/ˈpɪk.tʃər/", "🖼️", "Bức tranh"],
      ["Tick", "/tɪk/", "☑️", "Dấu chọn đúng"],
      ["Cross", "/krɒs/", "❌", "Dấu gạch chéo"],
      ["Spell", "/spel/", "🧩", "Đánh vần"],
      ["Match", "/mætʃ/", "🔗", "Nối cặp đúng"],
      ["Point", "/pɔɪnt/", "👉", "Chỉ vào hình"],
      ["Choose", "/tʃuːz/", "🎯", "Lựa chọn"],
      ["Listen", "/ˈlɪs.ən/", "👂", "Nghe thật kỹ"],
      ["Check", "/tʃek/", "🔍", "Kiểm tra lại"],
      ["Star", "/stɑːr/", "⭐", "Ngôi sao thưởng"],
    ],
  },
];

const PRIMARY35_BANKS: readonly TopicBank[] = [
  {
    topic: "Thời tiết & Môi trường",
    englishTopic: "Weather and Environment",
    iconEmoji: "🌍",
    themeColor: "emerald",
    words: [
      ["Spring", "/sprɪŋ/", "🌷", "Mùa xuân"],
      ["Summer", "/ˈsʌm.ər/", "🏖️", "Mùa hè"],
      ["Autumn", "/ˈɔː.təm/", "🍂", "Mùa thu"],
      ["Winter", "/ˈwɪn.tər/", "⛄", "Mùa đông"],
      ["Rainbow", "/ˈreɪn.boʊ/", "🌈", "Cầu vồng"],
      ["Recycle", "/ˌriːˈsaɪ.kəl/", "♻️", "Tái chế"],
      ["Forest", "/ˈfɒr.ɪst/", "🪵", "Khu rừng"],
      ["River", "/ˈrɪv.ər/", "🛶", "Dòng sông"],
      ["Clean", "/kliːn/", "✨", "Sạch sẽ"],
      ["Earth", "/ɜːrθ/", "🌍", "Trái Đất"],
      ["Mountain", "/ˈmaʊn.tən/", "🏔️", "Ngọn núi"],
      ["Waterfall", "/ˈwɔː.tər.fɔːl/", "🏞️", "Thác nước"],
      ["Island", "/ˈaɪ.lənd/", "🏝️", "Hòn đảo"],
      ["Beach", "/biːtʃ/", "🐚", "Bãi biển"],
      ["Valley", "/ˈvæl.i/", "🌄", "Thung lũng"],
    ],
  },
  {
    topic: "Học tập & Sinh hoạt",
    englishTopic: "Study and Routine",
    iconEmoji: "⏰",
    themeColor: "sky",
    words: [
      ["Wake up", "/weɪk ʌp/", "🐓", "Thức dậy"],
      ["Brush teeth", "/brʌʃ tiːθ/", "🪥", "Đánh răng"],
      ["Breakfast", "/ˈbrek.fəst/", "🥣", "Bữa ăn sáng"],
      ["Homework", "/ˈhoʊm.wɜːrk/", "📝", "Bài tập về nhà"],
      ["Sleep", "/sliːp/", "😴", "Đi ngủ"],
      ["English", "/ˈɪŋ.ɡlɪʃ/", "🔤", "Môn Tiếng Anh"],
      ["Math", "/mæθ/", "➗", "Môn Toán"],
      ["Science", "/ˈsaɪ.əns/", "🔬", "Môn Khoa học"],
      ["Art", "/ɑːrt/", "🖼️", "Môn Mỹ thuật"],
      ["Music", "/ˈmjuː.zɪk/", "🎵", "Môn Âm nhạc"],
      ["Reading", "/ˈriː.dɪŋ/", "📖", "Đọc sách"],
      ["Swimming", "/ˈswɪm.ɪŋ/", "🏊", "Bơi lội"],
      ["Painting", "/ˈpeɪn.tɪŋ/", "🖌️", "Vẽ tranh màu"],
      ["Cycling", "/ˈsaɪ.klɪŋ/", "🚴", "Đạp xe"],
      ["Cooking", "/ˈkʊk.ɪŋ/", "👩‍🍳", "Nấu ăn"],
    ],
  },
  {
    topic: "Nghề nghiệp & Thành phố",
    englishTopic: "Careers and City",
    iconEmoji: "🏙️",
    themeColor: "amber",
    words: [
      ["Doctor", "/ˈdɒk.tər/", "👩‍⚕️", "Bác sĩ"],
      ["Engineer", "/ˌen.dʒɪˈnɪr/", "👷", "Kỹ sư"],
      ["Pilot", "/ˈpaɪ.lət/", "👨‍✈️", "Phi công"],
      ["Chef", "/ʃef/", "👨‍🍳", "Đầu bếp"],
      ["Artist", "/ˈɑːr.tɪst/", "🧑‍🎨", "Họa sĩ"],
      ["Library", "/ˈlaɪ.brer.i/", "🏛️", "Thư viện"],
      ["Hospital", "/ˈhɒs.pɪ.təl/", "🏥", "Bệnh viện"],
      ["Museum", "/mjuːˈziː.əm/", "🏺", "Bảo tàng"],
      ["Park", "/pɑːrk/", "⛲", "Công viên"],
      ["Supermarket", "/ˈsuː.pər.mɑːr.kɪt/", "🛒", "Siêu thị"],
      ["Airport", "/ˈer.pɔːrt/", "🛫", "Sân bay"],
      ["Hotel", "/hoʊˈtel/", "🏨", "Khách sạn"],
      ["Suitcase", "/ˈsuːt.keɪs/", "🧳", "Chiếc va li"],
      ["Camera", "/ˈkæm.rə/", "📷", "Máy ảnh"],
      ["Ticket", "/ˈtɪk.ɪt/", "🎫", "Tấm vé"],
    ],
  },
  {
    topic: "Sức khỏe & Thể thao",
    englishTopic: "Health and Sports",
    iconEmoji: "⚽",
    themeColor: "rose",
    words: [
      ["Exercise", "/ˈek.sər.saɪz/", "🏋️", "Tập thể dục"],
      ["Vegetable", "/ˈvedʒ.tə.bəl/", "🥗", "Rau xanh"],
      ["Vitamin", "/ˈvaɪ.tə.mɪn/", "💊", "Chất bổ dưỡng"],
      ["Rest", "/rest/", "😌", "Nghỉ ngơi"],
      ["Hygiene", "/ˈhaɪ.dʒiːn/", "🧼", "Vệ sinh sạch sẽ"],
      ["Football", "/ˈfʊt.bɔːl/", "⚽", "Bóng đá"],
      ["Basketball", "/ˈbæs.kɪt.bɔːl/", "🏀", "Bóng rổ"],
      ["Badminton", "/ˈbæd.mɪn.tən/", "🏸", "Cầu lông"],
      ["Tennis", "/ˈten.ɪs/", "🎾", "Quần vợt"],
      ["Chess", "/tʃes/", "♟️", "Cờ vua"],
      ["Friendly", "/ˈfrend.li/", "🤝", "Thân thiện"],
      ["Brave", "/breɪv/", "🛡️", "Dũng cảm"],
      ["Kind", "/kaɪnd/", "🤲", "Tốt bụng"],
      ["Curious", "/ˈkjʊr.i.əs/", "🔍", "Ham học hỏi"],
      ["Cheerful", "/ˈtʃɪr.fəl/", "😄", "Vui tươi"],
    ],
  },
  {
    topic: "Khoa học & Văn hóa",
    englishTopic: "Science and Culture",
    iconEmoji: "🚀",
    themeColor: "violet",
    words: [
      ["Planet", "/ˈplæn.ɪt/", "🪐", "Hành tinh"],
      ["Rocket", "/ˈrɒk.ɪt/", "🚀", "Tên lửa"],
      ["Astronaut", "/ˈæs.trə.nɔːt/", "👩‍🚀", "Phi hành gia"],
      ["Galaxy", "/ˈɡæl.ək.si/", "🌌", "Thiên hà"],
      ["Telescope", "/ˈtel.ɪ.skoʊp/", "🔭", "Kính thiên văn"],
      ["Ocean", "/ˈoʊ.ʃən/", "🌊", "Đại dương"],
      ["Coral", "/ˈkɒr.əl/", "🐠", "San hô"],
      ["Shark", "/ʃɑːrk/", "🦈", "Cá mập"],
      ["Octopus", "/ˈɒk.tə.pəs/", "🐙", "Bạch tuộc"],
      ["Submarine", "/ˌsʌb.məˈriːn/", "🚤", "Tàu ngầm"],
      ["Festival", "/ˈfes.tɪ.vəl/", "🎉", "Lễ hội"],
      ["Lantern", "/ˈlæn.tərn/", "🏮", "Đèn lồng"],
      ["Fireworks", "/ˈfaɪər.wɜːrks/", "🎆", "Pháo hoa"],
      ["Lucky money", "/ˈlʌk.i ˈmʌn.i/", "🧧", "Tiền lì xì"],
      ["Tradition", "/trəˈdɪʃ.ən/", "🇻🇳", "Truyền thống"],
    ],
  },
  {
    topic: "Công nghệ & Máy tính",
    englishTopic: "Technology and Computers",
    iconEmoji: "💻",
    themeColor: "sky",
    words: [
      ["Laptop", "/ˈlæp.tɒp/", "💻", "Máy tính xách tay"],
      ["Tablet", "/ˈtæb.lət/", "📱", "Máy tính bảng"],
      ["Keyboard", "/ˈkiː.bɔːrd/", "⌨️", "Bàn phím"],
      ["Mouse", "/maʊs/", "🖱️", "Chuột máy tính"],
      ["Screen", "/skriːn/", "🖥️", "Màn hình"],
      ["Headphones", "/ˈhed.foʊnz/", "🎧", "Tai nghe"],
      ["Speaker", "/ˈspiː.kər/", "🔊", "Chiếc loa"],
      ["Battery", "/ˈbæt.ər.i/", "🔋", "Viên pin"],
      ["Internet", "/ˈɪn.tər.net/", "🌐", "Mạng toàn cầu"],
      ["Message", "/ˈmes.ɪdʒ/", "💬", "Tin nhắn"],
      ["Email", "/ˈiː.meɪl/", "📧", "Thư điện tử"],
      ["Robot", "/ˈroʊ.bɒt/", "🤖", "Người máy thông minh"],
      ["Code", "/koʊd/", "🧩", "Mã lập trình"],
      ["Printer", "/ˈprɪn.tər/", "🖨️", "Máy in"],
      ["Smartwatch", "/ˈsmɑːrt.wɒtʃ/", "⌚", "Đồng hồ thông minh"],
    ],
  },
  {
    topic: "Ẩm thực & Mua sắm",
    englishTopic: "Cooking and Shopping",
    iconEmoji: "🛒",
    themeColor: "orange",
    words: [
      ["Recipe", "/ˈres.ə.pi/", "📖", "Công thức nấu ăn"],
      ["Menu", "/ˈmen.juː/", "📋", "Thực đơn"],
      ["Waiter", "/ˈweɪ.tər/", "🧑‍🍳", "Người phục vụ"],
      ["Receipt", "/rɪˈsiːt/", "🧾", "Hóa đơn"],
      ["Wallet", "/ˈwɒl.ɪt/", "👛", "Chiếc ví"],
      ["Coin", "/kɔɪn/", "🪙", "Đồng xu"],
      ["Price", "/praɪs/", "🏷️", "Giá tiền"],
      ["Cart", "/kɑːrt/", "🛒", "Xe đẩy hàng"],
      ["Bakery", "/ˈbeɪ.kər.i/", "🥖", "Tiệm bánh"],
      ["Seafood", "/ˈsiː.fuːd/", "🦐", "Hải sản"],
      ["Dessert", "/dɪˈzɜːrt/", "🍮", "Món tráng miệng"],
      ["Spice", "/spaɪs/", "🧂", "Gia vị"],
      ["Pan", "/pæn/", "🍳", "Chiếc chảo"],
      ["Oven", "/ˈʌv.ən/", "🔥", "Lò nướng"],
      ["Napkin", "/ˈnæp.kɪn/", "🧻", "Khăn ăn"],
    ],
  },
  {
    topic: "Địa lý & Thế giới",
    englishTopic: "World Geography",
    iconEmoji: "🗺️",
    themeColor: "emerald",
    words: [
      ["Country", "/ˈkʌn.tri/", "🏳️", "Đất nước"],
      ["Capital", "/ˈkæp.ɪ.təl/", "🏛️", "Thủ đô"],
      ["Continent", "/ˈkɒn.tɪ.nənt/", "🌍", "Châu lục"],
      ["Desert", "/ˈdez.ərt/", "🏜️", "Sa mạc"],
      ["Volcano", "/vɒlˈkeɪ.noʊ/", "🌋", "Núi lửa"],
      ["Glacier", "/ˈɡleɪ.ʃər/", "🧊", "Sông băng"],
      ["Jungle", "/ˈdʒʌŋ.ɡəl/", "🌴", "Rừng nhiệt đới"],
      ["Canyon", "/ˈkæn.jən/", "🏜️", "Hẻm núi"],
      ["Harbor", "/ˈhɑːr.bər/", "⚓", "Bến cảng"],
      ["Compass", "/ˈkʌm.pəs/", "🧭", "La bàn"],
      ["North", "/nɔːrθ/", "⬆️", "Hướng Bắc"],
      ["South", "/saʊθ/", "⬇️", "Hướng Nam"],
      ["East", "/iːst/", "➡️", "Hướng Đông"],
      ["West", "/west/", "⬅️", "Hướng Tây"],
      ["Border", "/ˈbɔːr.dər/", "🗺️", "Đường biên giới"],
    ],
  },
  {
    topic: "Thế giới Động vật hoang dã",
    englishTopic: "Wildlife Discovery",
    iconEmoji: "🦁",
    themeColor: "amber",
    words: [
      ["Cheetah", "/ˈtʃiː.tə/", "🐆", "Báo săn"],
      ["Hippo", "/ˈhɪp.oʊ/", "🦛", "Hà mã"],
      ["Rhino", "/ˈraɪ.noʊ/", "🦏", "Tê giác"],
      ["Camel", "/ˈkæm.əl/", "🐪", "Lạc đà"],
      ["Penguin", "/ˈpeŋ.ɡwɪn/", "🐧", "Chim cánh cụt"],
      ["Eagle", "/ˈiː.ɡəl/", "🦅", "Chim đại bàng"],
      ["Parrot", "/ˈpær.ət/", "🦜", "Chú vẹt"],
      ["Peacock", "/ˈpiː.kɒk/", "🦚", "Chim công"],
      ["Crocodile", "/ˈkrɒk.ə.daɪl/", "🐊", "Cá sấu"],
      ["Chameleon", "/kəˈmiː.li.ən/", "🦎", "Tắc kè hoa"],
      ["Seal", "/siːl/", "🦭", "Hải cẩu"],
      ["Flamingo", "/fləˈmɪŋ.ɡoʊ/", "🦩", "Chim hồng hạc"],
      ["Bat", "/bæt/", "🦇", "Con dơi"],
      ["Hedgehog", "/ˈhedʒ.hɒɡ/", "🦔", "Con nhím"],
      ["Beaver", "/ˈbiː.vər/", "🦫", "Hải ly"],
    ],
  },
  {
    topic: "Thí nghiệm & Phát minh",
    englishTopic: "Science Experiments",
    iconEmoji: "🔬",
    themeColor: "violet",
    words: [
      ["Magnet", "/ˈmæɡ.nət/", "🧲", "Nam châm"],
      ["Microscope", "/ˈmaɪ.krə.skoʊp/", "🔬", "Kính hiển vi"],
      ["Battery", "/ˈbæt.ər.i/", "🔋", "Nguồn điện pin"],
      ["Light bulb", "/laɪt bʌlb/", "💡", "Bóng đèn"],
      ["Gravity", "/ˈɡræv.ə.ti/", "🍎", "Trọng lực"],
      ["Energy", "/ˈen.ər.dʒi/", "⚡", "Năng lượng"],
      ["Solar", "/ˈsoʊ.lər/", "☀️", "Năng lượng mặt trời"],
      ["Oxygen", "/ˈɒk.sɪ.dʒən/", "💨", "Khí ô xy"],
      ["Crystal", "/ˈkrɪs.təl/", "💎", "Tinh thể"],
      ["Liquid", "/ˈlɪk.wɪd/", "🧪", "Chất lỏng"],
      ["Solid", "/ˈsɒl.ɪd/", "🧊", "Chất rắn"],
      ["Steam", "/stiːm/", "♨️", "Hơi nước"],
      ["Lab", "/læb/", "🥼", "Phòng thí nghiệm"],
      ["Measure", "/ˈmeʒ.ər/", "📐", "Đo đạc"],
      ["Invent", "/ɪnˈvent/", "⚙️", "Phát minh"],
    ],
  },
  {
    topic: "Giao thông hiện đại",
    englishTopic: "Modern Transport",
    iconEmoji: "🚄",
    themeColor: "sky",
    words: [
      ["Subway", "/ˈsʌb.weɪ/", "🚇", "Tàu điện ngầm"],
      ["High-speed train", "/haɪ spiːd treɪn/", "🚄", "Tàu cao tốc"],
      ["Helicopter", "/ˈhel.ɪ.kɒp.tər/", "🚁", "Máy bay trực thăng"],
      ["Ferry", "/ˈfer.i/", "⛴️", "Chuyến phà"],
      ["Cruise ship", "/kruːz ʃɪp/", "🚢", "Du thuyền lớn"],
      ["Ambulance", "/ˈæm.bjə.ləns/", "🚑", "Xe cứu thương"],
      ["Fire truck", "/ˈfaɪər trʌk/", "🚒", "Xe cứu hỏa"],
      ["Scooter", "/ˈskuː.tər/", "🛴", "Xe trượt điện"],
      ["Tram", "/træm/", "🚊", "Xe điện mặt đất"],
      ["Cable car", "/ˈkeɪ.bəl kɑːr/", "🚡", "Cáp treo"],
      ["Station", "/ˈsteɪ.ʃən/", "🚉", "Nhà ga"],
      ["Runway", "/ˈrʌn.weɪ/", "🛬", "Đường băng"],
      ["Highway", "/ˈhaɪ.weɪ/", "🛣️", "Đường cao tốc"],
      ["Tunnel", "/ˈtʌn.əl/", "🚇", "Đường hầm"],
      ["Passenger", "/ˈpæs.ən.dʒər/", "🧳", "Hành khách"],
    ],
  },
  {
    topic: "Nghệ thuật & Biểu diễn",
    englishTopic: "Arts and Performance",
    iconEmoji: "🎭",
    themeColor: "rose",
    words: [
      ["Stage", "/steɪdʒ/", "🎭", "Sân khấu"],
      ["Concert", "/ˈkɒn.sərt/", "🎼", "Buổi hòa nhạc"],
      ["Actor", "/ˈæk.tər/", "🎬", "Diễn viên"],
      ["Choir", "/ˈkwaɪər/", "🎤", "Dàn đồng ca"],
      ["Orchestra", "/ˈɔːr.kɪ.strə/", "🎻", "Dàn nhạc giao hưởng"],
      ["Sculpture", "/ˈskʌlp.tʃər/", "🗿", "Tác phẩm điêu khắc"],
      ["Gallery", "/ˈɡæl.ər.i/", "🖼️", "Phòng triển lãm"],
      ["Sketch", "/sketʃ/", "✏️", "Bản phác thảo"],
      ["Costume", "/ˈkɒs.tjuːm/", "👘", "Trang phục biểu diễn"],
      ["Audience", "/ˈɔː.di.əns/", "👏", "Khán giả"],
      ["Melody", "/ˈmel.ə.di/", "🎵", "Giai điệu"],
      ["Rhythm", "/ˈrɪð.əm/", "🥁", "Nhịp điệu"],
      ["Poem", "/ˈpoʊ.əm/", "📜", "Bài thơ hay"],
      ["Puppet", "/ˈpʌp.ɪt/", "🪆", "Rối nước"],
      ["Spotlight", "/ˈspɒt.laɪt/", "🔦", "Ánh đèn sân khấu"],
    ],
  },
  {
    topic: "Kỹ năng sống & An toàn",
    englishTopic: "Life Skills and Safety",
    iconEmoji: "🛡️",
    themeColor: "emerald",
    words: [
      ["Helmet", "/ˈhel.mət/", "⛑️", "Mũ bảo hiểm"],
      ["Seatbelt", "/ˈsiːt.belt/", "🚗", "Dây an toàn"],
      ["First aid", "/fɜːrst eɪd/", "🩹", "Hộp sơ cứu"],
      ["Teamwork", "/ˈtiːm.wɜːrk/", "🤝", "Làm việc nhóm"],
      ["Polite", "/pəˈlaɪt/", "🙏", "Lễ phép"],
      ["Honest", "/ˈɒn.ɪst/", "💎", "Trung thực"],
      ["Patient", "/ˈpeɪ.ʃənt/", "⏳", "Kiên nhẫn"],
      ["Save", "/seɪv/", "🐷", "Tiết kiệm"],
      ["Plan", "/plæn/", "📅", "Lập kế hoạch"],
      ["Focus", "/ˈfoʊ.kəs/", "🎯", "Tập trung"],
      ["Listen", "/ˈlɪs.ən/", "👂", "Lắng nghe tôn trọng"],
      ["Help", "/help/", "🫶", "Sẵn sàng giúp đỡ"],
      ["Careful", "/ˈker.fəl/", "⚠️", "Cẩn thận"],
      ["Emergency", "/ɪˈmɜːr.dʒən.si/", "🚨", "Tình huống khẩn cấp"],
      ["Promise", "/ˈprɒm.ɪs/", "🤞", "Lời hứa"],
    ],
  },
  {
    topic: "Cắm trại & Khám phá thiên nhiên",
    englishTopic: "Camping Adventures",
    iconEmoji: "⛺",
    themeColor: "orange",
    words: [
      ["Tent", "/tent/", "⛺", "Chiếc lều trại"],
      ["Campfire", "/ˈkæmp.faɪər/", "🔥", "Lửa trại ấm"],
      ["Backpack", "/ˈbæk.pæk/", "🎒", "Ba lô dã ngoại"],
      ["Flashlight", "/ˈflæʃ.laɪt/", "🔦", "Đèn pin"],
      ["Trail", "/treɪl/", "🥾", "Đường mòn leo núi"],
      ["Binoculars", "/bɪˈnɒk.jə.lərz/", "🔭", "Ống nhòm"],
      ["Sleeping bag", "/ˈsliː.pɪŋ bæɡ/", "🛌", "Túi ngủ"],
      ["Canteen", "/kænˈtiːn/", "🥤", "Bình đựng nước"],
      ["Kayak", "/ˈkaɪ.æk/", "🛶", "Thuyền chèo tay"],
      ["Pinecone", "/ˈpaɪn.koʊn/", "🌲", "Quả thông"],
      ["Meadow", "/ˈmed.oʊ/", "🌼", "Đồng cỏ hoa"],
      ["Sunrise", "/ˈsʌn.raɪz/", "🌅", "Bình minh"],
      ["Sunset", "/ˈsʌn.set/", "🌇", "Hoàng hôn"],
      ["Stargaze", "/ˈstɑːr.ɡeɪz/", "🌌", "Ngắm bầu trời sao"],
      ["Wildlife", "/ˈwaɪld.laɪf/", "🦌", "Đời sống hoang dã"],
    ],
  },
  {
    topic: "Lịch sử & Di sản Việt Nam",
    englishTopic: "Vietnamese Heritage",
    iconEmoji: "🏯",
    themeColor: "amber",
    words: [
      ["Pagoda", "/pəˈɡoʊ.də/", "🏯", "Ngôi chùa cổ"],
      ["Temple", "/ˈtem.pəl/", "⛩️", "Đền thờ"],
      ["Citadel", "/ˈsɪt.ə.dəl/", "🏰", "Hoàng thành"],
      ["Bamboo", "/bæmˈbuː/", "🎋", "Cây tre Việt Nam"],
      ["Lotus", "/ˈloʊ.təs/", "🪷", "Hoa sen thơm"],
      ["Silk", "/sɪlk/", "🧣", "Lụa tơ tằm"],
      ["Pottery", "/ˈpɒt.ər.i/", "🏺", "Đồ gốm sứ"],
      ["Conical hat", "/ˈkɒn.ɪ.kəl hæt/", "👒", "Chiếc nón lá"],
      ["Dragon", "/ˈdræɡ.ən/", "🐉", "Hình tượng rồng"],
      ["Legend", "/ˈledʒ.ənd/", "📜", "Truyền thuyết"],
      ["Village", "/ˈvɪl.ɪdʒ/", "🏡", "Làng quê yên bình"],
      ["Terrace", "/ˈter.əs/", "🌾", "Ruộng bậc thang"],
      ["Bay", "/beɪ/", "🏝️", "Vịnh biển đẹp"],
      ["Cave", "/keɪv/", "🪨", "Hang động kỳ vĩ"],
      ["Heritage", "/ˈher.ɪ.tɪdʒ/", "🇻🇳", "Di sản quý báu"],
    ],
  },
  {
    topic: "Trồng cây & Nông nghiệp xanh",
    englishTopic: "Green Gardening",
    iconEmoji: "🌱",
    themeColor: "emerald",
    words: [
      ["Soil", "/sɔɪl/", "🪴", "Đất trồng màu mỡ"],
      ["Seedling", "/ˈsiːd.lɪŋ/", "🌱", "Cây non mới nhú"],
      ["Root", "/ruːt/", "🌿", "Bộ rễ cây"],
      ["Stem", "/stem/", "🎋", "Thân cây"],
      ["Petal", "/ˈpet.əl/", "🌸", "Cánh hoa"],
      ["Pollen", "/ˈpɒl.ən/", "🐝", "Phấn hoa"],
      ["Harvest", "/ˈhɑːr.vɪst/", "🌾", "Mùa thu hoạch"],
      ["Orchard", "/ˈɔːr.tʃərd/", "🍎", "Vườn cây ăn quả"],
      ["Greenhouse", "/ˈɡriːn.haʊs/", "🏡", "Nhà kính trồng cây"],
      ["Watering can", "/ˈwɔː.tər.ɪŋ kæn/", "🚿", "Bình tưới cây"],
      ["Shovel", "/ˈʃʌv.əl/", "⛏️", "Chiếc xẻng nhỏ"],
      ["Compost", "/ˈkɒm.poʊst/", "♻️", "Phân hữu cơ"],
      ["Sunlight", "/ˈsʌn.laɪt/", "☀️", "Ánh nắng mặt trời"],
      ["Bloom", "/bluːm/", "🌺", "Nở rộ"],
      ["Organic", "/ɔːrˈɡæn.ɪk/", "🥬", "Rau quả sạch"],
    ],
  },
  {
    topic: "Thời gian & Lịch trình",
    englishTopic: "Time and Schedules",
    iconEmoji: "🗓️",
    themeColor: "sky",
    words: [
      ["Calendar", "/ˈkæl.ən.dər/", "📅", "Tờ lịch năm"],
      ["Quarter", "/ˈkwɔːr.tər/", "🕒", "Mười lăm phút"],
      ["Midnight", "/ˈmɪd.naɪt/", "🕛", "Nửa đêm"],
      ["Noon", "/nuːn/", "☀️", "Giữa trưa"],
      ["Century", "/ˈsen.tʃər.i/", "🏛️", "Một thế kỷ"],
      ["Deadline", "/ˈded.laɪn/", "⏰", "Hạn hoàn thành"],
      ["Timetable", "/ˈtaɪm.teɪ.bəl/", "📋", "Thời khóa biểu"],
      ["Weekend", "/ˈwiːk.end/", "🎉", "Cuối tuần"],
      ["Weekday", "/ˈwiːk.deɪ/", "📚", "Ngày trong tuần"],
      ["Early", "/ˈɜːr.li/", "🌅", "Sớm hơn giờ"],
      ["Punctual", "/ˈpʌŋk.tʃu.əl/", "⌚", "Đúng giờ"],
      ["Holiday", "/ˈhɒl.ə.deɪ/", "🏖️", "Kỳ nghỉ lễ"],
      ["Semester", "/səˈmes.tər/", "🏫", "Học kỳ"],
      ["Moment", "/ˈmoʊ.mənt/", "✨", "Khoảnh khắc"],
      ["Future", "/ˈfjuː.tʃər/", "🚀", "Tương lai"],
    ],
  },
  {
    topic: "Kinh tế & Tiết kiệm nhí",
    englishTopic: "Smart Saving for Kids",
    iconEmoji: "💰",
    themeColor: "amber",
    words: [
      ["Piggy bank", "/ˈpɪɡ.i bæŋk/", "🐷", "Ống heo tiết kiệm"],
      ["Budget", "/ˈbʌdʒ.ɪt/", "📊", "Kế hoạch chi tiêu"],
      ["Allowance", "/əˈlaʊ.əns/", "💵", "Tiền tiêu vặt"],
      ["Donate", "/doʊˈneɪt/", "💝", "Quyên góp sẻ chia"],
      ["Need", "/niːd/", "🍞", "Nhu cầu thiết yếu"],
      ["Want", "/wɒnt/", "🎮", "Mong muốn thêm"],
      ["Value", "/ˈvæl.juː/", "💎", "Giá trị thật"],
      ["Earn", "/ɜːrn/", "⭐", "Tự làm ra"],
      ["Spend", "/spend/", "🛍️", "Chi tiêu hợp lý"],
      ["Change", "/tʃeɪndʒ/", "🪙", "Tiền thối lại"],
      ["Discount", "/ˈdɪs.kaʊnt/", "🏷️", "Giảm giá"],
      ["Receipt", "/rɪˈsiːt/", "🧾", "Biên lai mua hàng"],
      ["Goal", "/ɡoʊl/", "🎯", "Mục tiêu tiết kiệm"],
      ["Swap", "/swɒp/", "🔄", "Trao đổi đồ"],
      ["Share", "/ʃer/", "🤝", "Cùng chia sẻ"],
    ],
  },
  {
    topic: "Giao tiếp tiếng Anh thực tế",
    englishTopic: "Everyday Communication",
    iconEmoji: "💬",
    themeColor: "violet",
    words: [
      ["Introduce", "/ˌɪn.trəˈduːs/", "👋", "Giới thiệu bản thân"],
      ["Invite", "/ɪnˈvaɪt/", "💌", "Gửi lời mời"],
      ["Suggest", "/səˈdʒest/", "💡", "Đề xuất ý hay"],
      ["Agree", "/əˈɡriː/", "👍", "Đồng ý"],
      ["Explain", "/ɪkˈspleɪn/", "🗣️", "Giải thích rõ"],
      ["Apologize", "/əˈpɒl.ə.dʒaɪz/", "🙏", "Nói lời xin lỗi"],
      ["Congratulate", "/kənˈɡrætʃ.ə.leɪt/", "🎉", "Gửi lời chúc mừng"],
      ["Discuss", "/dɪˈskʌs/", "💬", "Thảo luận nhóm"],
      ["Compliment", "/ˈkɒm.plɪ.mənt/", "🌟", "Lời khen ngợi"],
      ["Advice", "/ədˈvaɪs/", "🧭", "Lời khuyên hữu ích"],
      ["Opinion", "/əˈpɪn.jən/", "💭", "Ý kiến cá nhân"],
      ["Reason", "/ˈriː.zən/", "🔍", "Lý do rõ ràng"],
      ["Example", "/ɪɡˈzæm.pəl/", "📌", "Ví dụ minh họa"],
      ["Summary", "/ˈsʌm.ər.i/", "📝", "Tóm tắt ngắn gọn"],
      ["Welcome", "/ˈwel.kəm/", "🤗", "Chào đón nồng nhiệt"],
    ],
  },
  {
    topic: "Chinh phục chuẩn Movers",
    englishTopic: "Movers Mastery",
    iconEmoji: "👑",
    themeColor: "rose",
    words: [
      ["Paragraph", "/ˈpær.ə.ɡræf/", "📄", "Đoạn văn ngắn"],
      ["Dialogue", "/ˈdaɪ.ə.lɒɡ/", "💬", "Đoạn hội thoại"],
      ["Grammar", "/ˈɡræm.ər/", "📐", "Ngữ pháp chuẩn"],
      ["Vocabulary", "/voʊˈkæb.jə.ler.i/", "📚", "Kho từ vựng"],
      ["Pronounce", "/prəˈnaʊns/", "🔊", "Phát âm chuẩn"],
      ["Translate", "/trænsˈleɪt/", "🌐", "Dịch nghĩa đúng"],
      ["Compare", "/kəmˈper/", "⚖️", "So sánh điểm giống khác"],
      ["Describe", "/dɪˈskraɪb/", "🖼️", "Miêu tả chi tiết"],
      ["Predict", "/prɪˈdɪkt/", "🔮", "Dự đoán nội dung"],
      ["Review", "/rɪˈvjuː/", "🔄", "Ôn tập củng cố"],
      ["Practice", "/ˈpræk.tɪs/", "🎯", "Luyện tập mỗi ngày"],
      ["Improve", "/ɪmˈpruːv/", "📈", "Tiến bộ vượt bậc"],
      ["Confident", "/ˈkɒn.fɪ.dənt/", "💪", "Tự tin giao tiếp"],
      ["Fluent", "/ˈfluː.ənt/", "✨", "Nói trôi chảy"],
      ["Champion", "/ˈtʃæm.pi.ən/", "🏆", "Nhà vô địch"],
    ],
  },
];

const BANKS_BY_STAGE: Record<KidStage, readonly TopicBank[]> = {
  preschool: PRESCHOOL_BANKS,
  primary_1_2: PRIMARY12_BANKS,
  primary_3_5: PRIMARY35_BANKS,
};

const FLAGSHIP_BY_STAGE: Record<KidStage, KidLesson[]> = {
  preschool: (preschoolFlagshipRaw as FlagshipFile).lessons,
  primary_1_2: (primary12FlagshipRaw as FlagshipFile).lessons,
  primary_3_5: (primary35FlagshipRaw as FlagshipFile).lessons,
};

const STAGE_PREFIX: Record<KidStage, string> = {
  preschool: "mn",
  primary_1_2: "l12",
  primary_3_5: "l35",
};

function slugifyVi(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getXpReward(diff: KidDifficulty): number {
  return diff === "hard" ? 120 : diff === "medium" ? 80 : 50;
}

/**
 * Deterministically picks 5 distinct word indices from a 15-word topic bank
 * so every slotIndex (0..49) receives a unique combination of 5 words.
 */
function pickFiveIndices(slotIndex: number, bankLen: number): number[] {
  // Using stride coprime to 15 (1, 2, 4, 7, 8, 11, 13, 14) + offset guarantees distinct 5-sets
  const coprimes = [1, 2, 4, 7, 8, 11, 13, 14];
  const stride = coprimes[Math.floor(slotIndex / bankLen) % coprimes.length];
  const start = (slotIndex * 3 + Math.floor(slotIndex / 7)) % bankLen;
  const result: number[] = [];
  let cursor = start;
  let guard = 0;
  while (result.length < 5 && guard < 100) {
    if (!result.includes(cursor)) result.push(cursor);
    cursor = (cursor + stride) % bankLen;
    guard++;
  }
  return result;
}

interface LessonDescriptor {
  kind: "flagship" | "generated";
  summary: KidLessonSummary;
  flagshipLesson?: KidLesson;
  bankIndex?: number;
  slotIndex?: number;
}

interface StageCatalog {
  summaries: KidLessonSummary[];
  descriptorsBySlug: Map<string, LessonDescriptor>;
  stats: StageCurriculumStats;
}

const catalogCache: Partial<Record<KidStage, StageCatalog>> = {};
let globalSlugToStage: Map<string, KidStage> | null = null;

function buildGeneratedLesson(
  stage: KidStage,
  summary: KidLessonSummary,
  bank: TopicBank,
  slot: ScenarioSlot
): KidLesson {
  const isPreschool = stage === "preschool";
  const isPrimary12 = stage === "primary_1_2";
  const indices = pickFiveIndices(slot.slotIndex, bank.words.length);

  const vocabCards: KidVocabCard[] = indices.map((wordIdx, pos) => {
    const [baseWord, ipa, emoji, baseVi] = bank.words[wordIdx];
    const useMod = Boolean(slot.modEn && slot.modVi);
    const word =
      useMod && !baseWord.includes(" ")
        ? `${slot.modEn} ${baseWord.toLowerCase()}`
        : baseWord;

    let meaningVi = baseVi;
    if (useMod && slot.modVi && !baseWord.includes(" ")) {
      meaningVi =
        slot.difficulty === "hard"
          ? `${slot.modVi} ${baseVi.toLowerCase()}`
          : `${baseVi} ${slot.modVi}`;
    }

    const cardId = `${summary.slug}-v${pos + 1}`;
    const exampleEn = slot.sentenceEn(word.toLowerCase());
    const exampleVi = slot.sentenceVi(meaningVi.toLowerCase());

    return {
      id: cardId,
      word,
      ipa,
      emoji,
      // Globally unique visual seed so NO TWO CARDS across all 15,000 share an image!
      visualSeed: cardId,
      meaningVi,
      exampleEn,
      exampleVi,
      cardBg: CARD_BGS[pos % CARD_BGS.length],
    };
  });

  const [w0, w1, w2, w3, w4] = vocabCards;
  const speakers = isPreschool
    ? [
        { name: "Thỏ Bông", emoji: "🐰" },
        { name: "Gấu Mật", emoji: "🐻" },
      ]
    : isPrimary12
    ? [
        { name: "Bé Na", emoji: "👧" },
        { name: "Minh", emoji: "👦" },
      ]
    : [
        { name: "Hà Linh", emoji: "👧" },
        { name: "Minh Khôi", emoji: "👦" },
      ];

  const storyLines: KidStoryLine[] = [
    {
      id: `${summary.slug}-s1`,
      speaker: speakers[0].name,
      emoji: speakers[0].emoji,
      en: `${w0.exampleEn} ${w1.exampleEn}`,
      vi: `${w0.exampleVi} ${w1.exampleVi}`,
    },
    {
      id: `${summary.slug}-s2`,
      speaker: speakers[1].name,
      emoji: speakers[1].emoji,
      en: `${w2.exampleEn} ${w3.exampleEn}`,
      vi: `${w2.exampleVi} ${w3.exampleVi}`,
    },
    {
      id: `${summary.slug}-s3`,
      speaker: speakers[0].name,
      emoji: speakers[0].emoji,
      en: w4.exampleEn,
      vi: w4.exampleVi,
    },
  ];

  const optCount = isPreschool ? 3 : 4;
  const makeOptions = (correctIdx: number) => {
    const others = vocabCards
      .filter((_, i) => i !== correctIdx)
      .slice(0, optCount - 1);
    const list = [vocabCards[correctIdx], ...others];
    const shift = (correctIdx + 1) % list.length;
    return [...list.slice(shift), ...list.slice(0, shift)].map((c) => ({
      label: c.word,
      emoji: c.emoji,
      visualSeed: c.visualSeed,
    }));
  };

  const quiz: KidQuizItem[] = [
    {
      id: `${summary.slug}-q1`,
      mode: "listen_pick",
      promptVi: "Bé hãy bấm loa nghe thật kỹ, rồi chọn đúng hình ảnh nhé!",
      audioText: w0.word,
      options: makeOptions(0),
      correctLabel: w0.word,
      praiseVi: `Giỏi quá! Đó chính là ${w0.meaningVi.toLowerCase()}.`,
    },
    {
      id: `${summary.slug}-q2`,
      mode: "picture_word",
      promptVi: `Hình ảnh ${w1.meaningVi.toLowerCase()} trong tiếng Anh là từ nào nhỉ?`,
      visualEmoji: w1.emoji,
      visualSeed: w1.visualSeed,
      options: makeOptions(1),
      correctLabel: w1.word,
      praiseVi: `Xuất sắc! Từ này có nghĩa là ${w1.meaningVi.toLowerCase()}.`,
    },
    {
      id: `${summary.slug}-q3`,
      mode: "listen_pick",
      promptVi: "Bé hãy lắng nghe thật kỹ và chọn đúng đáp án nhé!",
      audioText: w2.word,
      options: makeOptions(2),
      correctLabel: w2.word,
      praiseVi: `Tuyệt vời! Bé nhớ rất rõ từ ${w2.meaningVi.toLowerCase()}.`,
    },
    ...(isPreschool
      ? []
      : [
          {
            id: `${summary.slug}-q4`,
            mode: "picture_word" as const,
            promptVi: `Từ tiếng Anh nào có nghĩa là ${w3.meaningVi.toLowerCase()}?`,
            visualEmoji: w3.emoji,
            visualSeed: w3.visualSeed,
            options: makeOptions(3),
            correctLabel: w3.word,
            praiseVi: `Hoan hô! Em trả lời chính xác là ${w3.meaningVi.toLowerCase()}.`,
          },
        ]),
  ];

  return {
    slug: summary.slug,
    lessonNumber: summary.lessonNumber,
    title: summary.title,
    englishTitle: summary.englishTitle,
    stage,
    difficulty: summary.difficulty,
    xpReward: summary.xpReward,
    topic: summary.topic,
    iconEmoji: summary.iconEmoji,
    visualSeed: summary.visualSeed,
    themeColor: summary.themeColor,
    durationMinutes: summary.durationMinutes,
    aiTeacherIntro: summary.aiTeacherIntro,
    vocabCards,
    storyLines,
    quiz,
  };
}

function buildStageCatalog(stage: KidStage): StageCatalog {
  const cached = catalogCache[stage];
  if (cached) return cached;

  const banks = BANKS_BY_STAGE[stage];
  const flagships = FLAGSHIP_BY_STAGE[stage];
  const prefix = STAGE_PREFIX[stage];

  // Track how many flagship lessons already occupy each topic (all flagships start in Easy!)
  const flagshipByTopic = new Map<string, KidLesson[]>();
  for (const fl of flagships) {
    const arr = flagshipByTopic.get(fl.topic) ?? [];
    arr.push(fl);
    flagshipByTopic.set(fl.topic, arr);
  }

  const rawEntries: Array<{
    kind: "flagship" | "generated";
    difficulty: KidDifficulty;
    topicOrder: number;
    slotIndex: number;
    isPinnedTrial: boolean;
    flagship?: KidLesson;
    bankIndex: number;
  }> = [];

  const PINNED_TRIAL_SLUGS = new Set([
    "mau-sac-cau-vong",
    "gia-dinh-yeu-thuong",
    "thoi-tiet-va-bon-mua",
  ]);

  // Build EXACTLY 50 lessons per topic × 20 topics = 1,000 lessons per stage!
  banks.forEach((bank, bankIdx) => {
    const topicFlagships = flagshipByTopic.get(bank.topic) ?? [];

    for (let slotIdx = 0; slotIdx < 50; slotIdx++) {
      const slot = SCENARIO_SLOTS[slotIdx];
      if (slotIdx < topicFlagships.length) {
        const fl = topicFlagships[slotIdx];
        rawEntries.push({
          kind: "flagship",
          difficulty: "easy",
          topicOrder: bankIdx,
          slotIndex: slotIdx,
          isPinnedTrial: PINNED_TRIAL_SLUGS.has(fl.slug),
          flagship: fl,
          bankIndex: bankIdx,
        });
      } else {
        rawEntries.push({
          kind: "generated",
          difficulty: slot.difficulty,
          topicOrder: bankIdx,
          slotIndex: slotIdx,
          isPinnedTrial: false,
          bankIndex: bankIdx,
        });
      }
    }
  });

  // Sort globally strictly from Easy -> Medium -> Hard (with pinned trial lesson #1 first, then round-robin across topics for engaging variety!)
  const DIFF_RANK: Record<KidDifficulty, number> = {
    easy: 0,
    medium: 1,
    hard: 2,
  };

  rawEntries.sort((a, b) => {
    if (a.isPinnedTrial !== b.isPinnedTrial) return a.isPinnedTrial ? -1 : 1;
    if (a.difficulty !== b.difficulty) {
      return DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty];
    }
    if (a.kind !== b.kind) return a.kind === "flagship" ? -1 : 1;
    if (a.slotIndex !== b.slotIndex) return a.slotIndex - b.slotIndex;
    return a.topicOrder - b.topicOrder;
  });

  const summaries: KidLessonSummary[] = [];
  const descriptorsBySlug = new Map<string, LessonDescriptor>();
  const topicStatMap = new Map<string, TopicDifficultyStat>();

  for (const bank of banks) {
    topicStatMap.set(bank.topic, {
      topic: bank.topic,
      total: 0,
      easy: 0,
      medium: 0,
      hard: 0,
    });
  }

  let easyCount = 0;
  let mediumCount = 0;
  let hardCount = 0;

  rawEntries.forEach((entry, idx) => {
    const lessonNumber = idx + 1;
    const bank = banks[entry.bankIndex];
    const slot = SCENARIO_SLOTS[entry.slotIndex];
    const diff = entry.difficulty;

    if (diff === "easy") easyCount++;
    else if (diff === "medium") mediumCount++;
    else hardCount++;

    const tStat = topicStatMap.get(bank.topic)!;
    tStat.total += 1;
    tStat[diff] += 1;

    if (entry.kind === "flagship" && entry.flagship) {
      const fl: KidLesson = {
        ...entry.flagship,
        lessonNumber,
        difficulty: diff,
        xpReward: getXpReward(diff),
        visualSeed: entry.flagship.slug,
        vocabCards: entry.flagship.vocabCards.map((c) => ({
          ...c,
          visualSeed: c.id,
        })),
        quiz: entry.flagship.quiz.map((q) => {
          const matchingCard = entry.flagship!.vocabCards.find(
            (c) => c.word === q.correctLabel
          );
          return {
            ...q,
            visualSeed: matchingCard?.id ?? q.id,
            options: q.options.map((o) => {
              const oc = entry.flagship!.vocabCards.find(
                (c) => c.word === o.label
              );
              return { ...o, visualSeed: oc?.id ?? `${q.id}-${o.label}` };
            }),
          };
        }),
      };

      const summary = toKidLessonSummary(fl, lessonNumber);
      summaries.push(summary);
      descriptorsBySlug.set(summary.slug, {
        kind: "flagship",
        summary,
        flagshipLesson: fl,
      });
    } else {
      const padded = String(lessonNumber).padStart(4, "0");
      const title = `${slot.titlePrefixVi} ${bank.topic}`;
      const englishTitle = `${bank.englishTopic} — ${slot.titleSuffixEn}`;
      const slug = `${prefix}-${padded}-${slugifyVi(bank.topic).slice(0, 18)}-${slugifyVi(slot.titleSuffixEn).slice(0, 16)}`;

      const isPreschool = stage === "preschool";
      const isPrimary12 = stage === "primary_1_2";
      const aiTeacherIntro = isPreschool
        ? `Chào bé yêu! Hôm nay, cô sẽ cùng bé khám phá bài ${title}. Bé hãy nhìn hình lớn, bấm nghe Tiếng Anh và Tiếng Việt thật vui nhé!`
        : isPrimary12
        ? `Chào các bạn nhỏ! Hôm nay, chúng mình cùng học bài ${title} để tích lũy thêm điểm kinh nghiệm và leo bảng xếp hạng nhé!`
        : `Chào các bạn học sinh! Chào mừng đến với thử thách ${title}. Hãy luyện phát âm chuẩn để thu thập thật nhiều điểm kinh nghiệm nhé!`;

      const summary: KidLessonSummary = {
        slug,
        lessonNumber,
        title,
        englishTitle,
        stage,
        difficulty: diff,
        xpReward: getXpReward(diff),
        topic: bank.topic,
        iconEmoji: bank.iconEmoji,
        visualSeed: slug,
        themeColor: THEME_COLORS[(entry.bankIndex + entry.slotIndex) % THEME_COLORS.length],
        durationMinutes: isPreschool ? 4 : isPrimary12 ? 6 : 8,
        vocabCount: 5,
        aiTeacherIntro,
      };

      summaries.push(summary);
      descriptorsBySlug.set(slug, {
        kind: "generated",
        summary,
        bankIndex: entry.bankIndex,
        slotIndex: entry.slotIndex,
      });
    }
  });

  const stats: StageCurriculumStats = {
    stage,
    total: summaries.length,
    easy: easyCount,
    medium: mediumCount,
    hard: hardCount,
    topicCount: banks.length,
    topics: Array.from(topicStatMap.values()),
  };

  const catalog: StageCatalog = { summaries, descriptorsBySlug, stats };
  catalogCache[stage] = catalog;
  return catalog;
}

function ensureGlobalSlugMap(): Map<string, KidStage> {
  if (globalSlugToStage) return globalSlugToStage;
  const map = new Map<string, KidStage>();
  for (const stage of ["preschool", "primary_1_2", "primary_3_5"] as KidStage[]) {
    const cat = buildStageCatalog(stage);
    for (const slug of cat.descriptorsBySlug.keys()) {
      map.set(slug, stage);
    }
  }
  globalSlugToStage = map;
  return map;
}

export function getStageCurriculumStats(stage: KidStage): StageCurriculumStats {
  return buildStageCatalog(stage).stats;
}

export function getAllStageStats(): Record<KidStage, StageCurriculumStats> {
  return {
    preschool: getStageCurriculumStats("preschool"),
    primary_1_2: getStageCurriculumStats("primary_1_2"),
    primary_3_5: getStageCurriculumStats("primary_3_5"),
  };
}

export function getStageLessonSummaries(stage: KidStage): KidLessonSummary[] {
  return buildStageCatalog(stage).summaries;
}

export function getAllLessonSummaries(): KidLessonSummary[] {
  return [
    ...getStageLessonSummaries("preschool"),
    ...getStageLessonSummaries("primary_1_2"),
    ...getStageLessonSummaries("primary_3_5"),
  ];
}

export function getLessonSummaryBySlug(slug: string): KidLessonSummary | undefined {
  const stage = ensureGlobalSlugMap().get(slug);
  if (!stage) return undefined;
  return buildStageCatalog(stage).descriptorsBySlug.get(slug)?.summary;
}

export function getFullLessonBySlug(slug: string): KidLesson | undefined {
  const stage = ensureGlobalSlugMap().get(slug);
  if (!stage) return undefined;
  const catalog = buildStageCatalog(stage);
  const desc = catalog.descriptorsBySlug.get(slug);
  if (!desc) return undefined;
  if (desc.kind === "flagship" && desc.flagshipLesson) {
    return desc.flagshipLesson;
  }
  const bank = BANKS_BY_STAGE[stage][desc.bankIndex ?? 0];
  const slot = SCENARIO_SLOTS[desc.slotIndex ?? 0];
  return buildGeneratedLesson(stage, desc.summary, bank, slot);
}

export function queryStageLessonSummaries(params: {
  stage: KidStage;
  extraTopSummaries?: KidLessonSummary[];
  topic?: string;
  difficulty?: KidDifficulty | "ALL";
  q?: string;
  page?: number;
  limit?: number;
}): {
  items: KidLessonSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: StageCurriculumStats;
} {
  const catalog = buildStageCatalog(params.stage);
  const extra = (params.extraTopSummaries ?? []).filter(
    (s) => s.stage === params.stage
  );

  // Merge CMS/AI lessons at top without duplicating slugs
  const seen = new Set<string>();
  const combined: KidLessonSummary[] = [];
  for (const item of [...extra, ...catalog.summaries]) {
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    combined.push(item);
  }

  const topicFilter = params.topic && params.topic !== "ALL" ? params.topic : null;
  const diffFilter =
    params.difficulty && params.difficulty !== "ALL" ? params.difficulty : null;
  const query = (params.q ?? "").trim().toLowerCase();

  const filtered = combined.filter((lesson) => {
    if (topicFilter && lesson.topic !== topicFilter) return false;
    if (diffFilter && lesson.difficulty !== diffFilter) return false;
    if (query) {
      const numStr = String(lesson.lessonNumber);
      return (
        lesson.title.toLowerCase().includes(query) ||
        lesson.englishTitle.toLowerCase().includes(query) ||
        lesson.topic.toLowerCase().includes(query) ||
        numStr === query ||
        `#${numStr}` === query
      );
    }
    return true;
  });

  const limit = Math.min(48, Math.max(1, params.limit ?? 12));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(totalPages, Math.max(1, params.page ?? 1));
  const start = (page - 1) * limit;

  return {
    items: filtered.slice(start, start + limit),
    total,
    page,
    limit,
    totalPages,
    stats: catalog.stats,
  };
}
