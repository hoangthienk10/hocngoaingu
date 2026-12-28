import type {
  KidLesson,
  KidQuizItem,
  KidStage,
  KidStoryLine,
  KidVocabCard,
} from "@/types/kids";

export interface GenerateLessonRequest {
  topic: string;
  stage: KidStage;
  style?: "cards" | "story" | "game";
}

interface ThemeBankEntry {
  keywords: string[];
  englishTitle: string;
  titleVi: string;
  iconEmoji: string;
  themeColor: KidLesson["themeColor"];
  words: Omit<KidVocabCard, "id" | "cardBg">[];
}

const CARD_BACKGROUNDS = [
  "bg-rose-50 border-rose-200",
  "bg-sky-50 border-sky-200",
  "bg-amber-50 border-amber-200",
  "bg-emerald-50 border-emerald-200",
  "bg-violet-50 border-violet-200",
];

const KIDS_THEME_BANK: ThemeBankEntry[] = [
  {
    keywords: ["khủng long", "khung long", "dinosaur", "dino"],
    englishTitle: "Awesome Dinosaurs",
    titleVi: "Thế giới Khủng Long kỳ thú",
    iconEmoji: "🦕",
    themeColor: "emerald",
    words: [
      {
        word: "Dinosaur",
        ipa: "/ˈdaɪ.nə.sɔːr/",
        emoji: "🦕",
        meaningVi: "Khủng long",
        exampleEn: "The green dinosaur is very tall!",
        exampleVi: "Chú khủng long xanh rất cao lớn!",
      },
      {
        word: "Roar",
        ipa: "/rɔːr/",
        emoji: "🦖",
        meaningVi: "Tiếng gầm",
        exampleEn: "T-Rex makes a loud roar!",
        exampleVi: "Khủng long T-Rex gầm thật to!",
      },
      {
        word: "Egg",
        ipa: "/eɡ/",
        emoji: "🥚",
        meaningVi: "Quả trứng",
        exampleEn: "A baby dino comes out of the egg.",
        exampleVi: "Một chú khủng long con nở ra từ quả trứng.",
      },
      {
        word: "Tail",
        ipa: "/teɪl/",
        emoji: "🌿",
        meaningVi: "Cái đuôi",
        exampleEn: "The dinosaur has a long tail.",
        exampleVi: "Chú khủng long có cái đuôi thật dài.",
      },
      {
        word: "Leaf",
        ipa: "/liːf/",
        emoji: "🍃",
        meaningVi: "Chiếc lá cây",
        exampleEn: "Friendly dinosaurs eat green leaves.",
        exampleVi: "Những chú khủng long hiền lành ăn lá cây xanh.",
      },
    ],
  },
  {
    keywords: ["vũ trụ", "vu tru", "hành tinh", "space", "planet", "rocket", "sao"],
    englishTitle: "Space Adventure",
    titleVi: "Phiêu lưu Vũ trụ & Các vì sao",
    iconEmoji: "🚀",
    themeColor: "violet",
    words: [
      {
        word: "Rocket",
        ipa: "/ˈrɒk.ɪt/",
        emoji: "🚀",
        meaningVi: "Tên lửa",
        exampleEn: "The rocket flies up to the stars!",
        exampleVi: "Chiếc tên lửa bay vút lên những vì sao!",
      },
      {
        word: "Star",
        ipa: "/stɑːr/",
        emoji: "⭐",
        meaningVi: "Ngôi sao",
        exampleEn: "Look at the bright yellow star.",
        exampleVi: "Nhìn ngôi sao vàng sáng lấp lánh kìa.",
      },
      {
        word: "Moon",
        ipa: "/muːn/",
        emoji: "🌙",
        meaningVi: "Mặt trăng",
        exampleEn: "The moon shines at night.",
        exampleVi: "Mặt trăng tỏa sáng vào ban đêm.",
      },
      {
        word: "Planet",
        ipa: "/ˈplæn.ɪt/",
        emoji: "🪐",
        meaningVi: "Hành tinh",
        exampleEn: "Earth is our blue planet.",
        exampleVi: "Trái Đất là hành tinh xanh của chúng ta.",
      },
      {
        word: "Astronaut",
        ipa: "/ˈæs.trə.nɔːt/",
        emoji: "👩‍🚀",
        meaningVi: "Phi hành gia",
        exampleEn: "The astronaut floats in space!",
        exampleVi: "Cô phi hành gia bay lơ lửng trong vũ trụ!",
      },
    ],
  },
  {
    keywords: ["xe", "giao thông", "giao thong", "ô tô", "o to", "vehicle", "car", "transport"],
    englishTitle: "Zooming Vehicles",
    titleVi: "Các phương tiện giao thông vui nhộn",
    iconEmoji: "🚒",
    themeColor: "orange",
    words: [
      {
        word: "Car",
        ipa: "/kɑːr/",
        emoji: "🚗",
        meaningVi: "Xe ô tô",
        exampleEn: "My dad drives a red car.",
        exampleVi: "Bố em lái một chiếc ô tô màu đỏ.",
      },
      {
        word: "Bus",
        ipa: "/bʌs/",
        emoji: "🚌",
        meaningVi: "Xe buýt",
        exampleEn: "The yellow school bus is here!",
        exampleVi: "Xe buýt đi học màu vàng đến rồi!",
      },
      {
        word: "Train",
        ipa: "/treɪn/",
        emoji: "🚂",
        meaningVi: "Tàu hỏa",
        exampleEn: "The train goes choo-choo!",
        exampleVi: "Đoàn tàu hỏa chạy xình xịch!",
      },
      {
        word: "Airplane",
        ipa: "/ˈeə.pleɪn/",
        emoji: "✈️",
        meaningVi: "Máy bay",
        exampleEn: "The airplane flies high in the sky.",
        exampleVi: "Chiếc máy bay bay cao trên bầu trời.",
      },
      {
        word: "Bicycle",
        ipa: "/ˈbaɪ.sɪ.kəl/",
        emoji: "🚲",
        meaningVi: "Xe đạp",
        exampleEn: "I ride my bicycle in the park.",
        exampleVi: "Em đạp xe đạp trong công viên.",
      },
    ],
  },
  {
    keywords: ["đại dương", "dai duong", "biển", "bien", "cá", "ocean", "sea", "fish"],
    englishTitle: "Under the Sea",
    titleVi: "Khám phá Đại dương Xanh",
    iconEmoji: "🐳",
    themeColor: "sky",
    words: [
      {
        word: "Whale",
        ipa: "/weɪl/",
        emoji: "🐳",
        meaningVi: "Cá voi",
        exampleEn: "The blue whale is huge and friendly.",
        exampleVi: "Chú cá voi xanh to lớn và thân thiện.",
      },
      {
        word: "Dolphin",
        ipa: "/ˈdɒl.fɪn/",
        emoji: "🐬",
        meaningVi: "Cá heo",
        exampleEn: "The dolphin jumps above the waves.",
        exampleVi: "Chú cá heo nhảy lên trên ngọn sóng.",
      },
      {
        word: "Octopus",
        ipa: "/ˈɒk.tə.pəs/",
        emoji: "🐙",
        meaningVi: "Bạch tuộc",
        exampleEn: "An octopus has eight long arms!",
        exampleVi: "Một chú bạch tuộc có tám chiếc xúc tu dài!",
      },
      {
        word: "Turtle",
        ipa: "/ˈtɜː.təl/",
        emoji: "🐢",
        meaningVi: "Rùa biển",
        exampleEn: "The sea turtle swims slowly.",
        exampleVi: "Chú rùa biển bơi thật chậm rãi.",
      },
      {
        word: "Starfish",
        ipa: "/ˈstɑː.fɪʃ/",
        emoji: "⭐",
        meaningVi: "Sao biển",
        exampleEn: "I found a bright starfish on the sand.",
        exampleVi: "Em thấy một chú sao biển sáng rực trên cát.",
      },
    ],
  },
  {
    keywords: ["trái cây", "trai cay", "hoa quả", "hoa qua", "fruit", "đồ ăn", "do an", "food", "món ăn"],
    englishTitle: "Yummy Fruits & Food",
    titleVi: "Trái cây & Món ngon bé thích",
    iconEmoji: "🍓",
    themeColor: "rose",
    words: [
      {
        word: "Apple",
        ipa: "/ˈæp.əl/",
        emoji: "🍎",
        meaningVi: "Quả táo",
        exampleEn: "An apple a day keeps me strong!",
        exampleVi: "Mỗi ngày một quả táo giúp bé khỏe mạnh!",
      },
      {
        word: "Banana",
        ipa: "/bəˈnɑː.nə/",
        emoji: "🍌",
        meaningVi: "Quả chuối",
        exampleEn: "Monkeys love sweet yellow bananas.",
        exampleVi: "Các bạn khỉ rất thích chuối vàng ngọt.",
      },
      {
        word: "Strawberry",
        ipa: "/ˈstrɔː.bər.i/",
        emoji: "🍓",
        meaningVi: "Quả dâu tây",
        exampleEn: "This strawberry is red and yummy.",
        exampleVi: "Quả dâu tây này đỏ mọng và ngon tuyệt.",
      },
      {
        word: "Watermelon",
        ipa: "/ˈwɔː.təˌmel.ən/",
        emoji: "🍉",
        meaningVi: "Quả dưa hấu",
        exampleEn: "We eat cool watermelon in summer.",
        exampleVi: "Chúng mình ăn dưa hấu mát lạnh vào mùa hè.",
      },
      {
        word: "Milk",
        ipa: "/mɪlk/",
        emoji: "🥛",
        meaningVi: "Sữa tươi",
        exampleEn: "I drink warm milk every morning.",
        exampleVi: "Bé uống sữa ấm mỗi buổi sáng.",
      },
    ],
  },
  {
    keywords: ["tết", "tet", "lễ hội", "le hoi", "vietnam", "mùa xuân"],
    englishTitle: "Happy Tet Holiday",
    titleVi: "Ngày Tết Việt Nam vui tươi",
    iconEmoji: "🧧",
    themeColor: "rose",
    words: [
      {
        word: "Lucky money",
        ipa: "/ˈlʌk.i ˈmʌn.i/",
        emoji: "🧧",
        meaningVi: "Bao lì xì đầu năm",
        exampleEn: "Grandparents give me red lucky money!",
        exampleVi: "Ông bà tặng cho bé phong bao lì xì đỏ!",
      },
      {
        word: "Flower",
        ipa: "/ˈflaʊ.ər/",
        emoji: "🌼",
        meaningVi: "Hoa mai / Hoa đào",
        exampleEn: "Yellow flowers bloom at Tet.",
        exampleVi: "Hoa mai vàng nở rộ vào ngày Tết.",
      },
      {
        word: "Fireworks",
        ipa: "/ˈfaɪə.wɜːks/",
        emoji: "🎆",
        meaningVi: "Pháo hoa",
        exampleEn: "Colorful fireworks light up the sky.",
        exampleVi: "Pháo hoa rực rỡ thắp sáng bầu trời.",
      },
      {
        word: "Family",
        ipa: "/ˈfæm.əl.i/",
        emoji: "👨‍👩‍👧‍👦",
        meaningVi: "Gia đình sum họp",
        exampleEn: "My whole family celebrates Tet together.",
        exampleVi: "Cả gia đình em cùng đón Tết bên nhau.",
      },
      {
        word: "Wish",
        ipa: "/wɪʃ/",
        emoji: "✨",
        meaningVi: "Lời chúc Tết",
        exampleEn: "I wish you a Happy New Year!",
        exampleVi: "Con kính chúc ông bà Năm Mới vui vẻ!",
      },
    ],
  },
  {
    keywords: ["nghề", "nghe nghiep", "job", "doctor", "teacher", "công việc"],
    englishTitle: "Dream Jobs",
    titleVi: "Nghề nghiệp mơ ước của bé",
    iconEmoji: "👩‍⚕️",
    themeColor: "sky",
    words: [
      {
        word: "Teacher",
        ipa: "/ˈtiː.tʃər/",
        emoji: "👩‍🏫",
        meaningVi: "Cô giáo / Thầy giáo",
        exampleEn: "My teacher helps me read English.",
        exampleVi: "Cô giáo giúp em đọc tiếng Anh.",
      },
      {
        word: "Doctor",
        ipa: "/ˈdɒk.tər/",
        emoji: "👩‍⚕️",
        meaningVi: "Bác sĩ",
        exampleEn: "The doctor takes care of sick people.",
        exampleVi: "Bác sĩ chăm sóc mọi người khi bị ốm.",
      },
      {
        word: "Chef",
        ipa: "/ʃef/",
        emoji: "👨‍🍳",
        meaningVi: "Đầu bếp",
        exampleEn: "The chef cooks delicious soup.",
        exampleVi: "Chú đầu bếp nấu món súp thật ngon.",
      },
      {
        word: "Firefighter",
        ipa: "/ˈfaɪəˌfaɪ.tər/",
        emoji: "👨‍🚒",
        meaningVi: "Lính cứu hỏa",
        exampleEn: "Firefighters are very brave!",
        exampleVi: "Các chú lính cứu hỏa thật dũng cảm!",
      },
      {
        word: "Pilot",
        ipa: "/ˈpaɪ.lət/",
        emoji: "👩‍✈️",
        meaningVi: "Phi công",
        exampleEn: "A pilot flies airplanes across the world.",
        exampleVi: "Phi công lái máy bay đi khắp thế giới.",
      },
    ],
  },
  {
    keywords: ["công chúa", "cong chua", "cổ tích", "co tich", "princess", "castle", "lâu đài"],
    englishTitle: "Fairy Tale Kingdom",
    titleVi: "Vương quốc Cổ tích & Công chúa",
    iconEmoji: "👑",
    themeColor: "rose",
    words: [
      { word: "Princess", ipa: "/ˈprɪn.ses/", emoji: "👸", meaningVi: "Công chúa", exampleEn: "The kind princess smiles warmly.", exampleVi: "Nàng công chúa hiền lành mỉm cười thật ấm áp." },
      { word: "Castle", ipa: "/ˈkɑː.səl/", emoji: "🏰", meaningVi: "Lâu đài", exampleEn: "The tall castle stands on the hill.", exampleVi: "Tòa lâu đài cao đứng trên ngọn đồi." },
      { word: "Crown", ipa: "/kraʊn/", emoji: "👑", meaningVi: "Vương miện", exampleEn: "She wears a shiny golden crown.", exampleVi: "Cô ấy đội chiếc vương miện vàng lấp lánh." },
      { word: "Fairy", ipa: "/ˈfeə.ri/", emoji: "🧚", meaningVi: "Cô tiên nhỏ", exampleEn: "The little fairy waves a magic wand.", exampleVi: "Cô tiên nhỏ vẫy chiếc đũa thần kỳ." },
      { word: "Unicorn", ipa: "/ˈjuː.nɪ.kɔːn/", emoji: "🦄", meaningVi: "Kỳ lân", exampleEn: "The white unicorn loves rainbows.", exampleVi: "Chú kỳ lân trắng rất yêu cầu vồng." },
    ],
  },
  {
    keywords: ["siêu nhân", "sieu nhan", "anh hùng", "anh hung", "hero", "superhero", "robot"],
    englishTitle: "Little Superheroes",
    titleVi: "Siêu anh hùng & Robot thông minh",
    iconEmoji: "🦸",
    themeColor: "sky",
    words: [
      { word: "Hero", ipa: "/ˈhɪə.rəʊ/", emoji: "🦸", meaningVi: "Siêu anh hùng", exampleEn: "Every kind child can be a hero!", exampleVi: "Mỗi bạn nhỏ tốt bụng đều có thể là siêu anh hùng!" },
      { word: "Robot", ipa: "/ˈrəʊ.bɒt/", emoji: "🤖", meaningVi: "Người máy", exampleEn: "The friendly robot helps tidy up.", exampleVi: "Chú robot thân thiện giúp dọn dẹp phòng." },
      { word: "Shield", ipa: "/ʃiːld/", emoji: "🛡️", meaningVi: "Chiếc khiên", exampleEn: "The bright shield keeps friends safe.", exampleVi: "Chiếc khiên sáng giúp bảo vệ bạn bè an toàn." },
      { word: "Brave", ipa: "/breɪv/", emoji: "💪", meaningVi: "Dũng cảm", exampleEn: "I am brave when I try new things.", exampleVi: "Bé rất dũng cảm khi thử những điều mới." },
      { word: "Fly", ipa: "/flaɪ/", emoji: "⚡", meaningVi: "Bay lên", exampleEn: "The hero can fly over the clouds!", exampleVi: "Siêu anh hùng có thể bay qua những đám mây!" },
    ],
  },
  {
    keywords: ["bóng đá", "bong da", "thể thao", "the thao", "sport", "football", "soccer", "bơi"],
    englishTitle: "Fun Sports & Games",
    titleVi: "Thể thao năng động & Bóng đá",
    iconEmoji: "⚽",
    themeColor: "emerald",
    words: [
      { word: "Football", ipa: "/ˈfʊt.bɔːl/", emoji: "⚽", meaningVi: "Bóng đá", exampleEn: "Let's play football in the yard!", exampleVi: "Chúng mình cùng đá bóng ngoài sân nhé!" },
      { word: "Swim", ipa: "/swɪm/", emoji: "🏊", meaningVi: "Bơi lội", exampleEn: "I learn to swim in the blue pool.", exampleVi: "Bé học bơi trong hồ nước xanh mát." },
      { word: "Run", ipa: "/rʌn/", emoji: "🏃", meaningVi: "Chạy bộ", exampleEn: "Run fast toward the finish line!", exampleVi: "Chạy thật nhanh về đích nào!" },
      { word: "Team", ipa: "/tiːm/", emoji: "🤝", meaningVi: "Đội nhóm", exampleEn: "Our team cheers for each other.", exampleVi: "Đội của chúng mình luôn cổ vũ nhau." },
      { word: "Trophy", ipa: "/ˈtrəʊ.fi/", emoji: "🏆", meaningVi: "Chiếc cúp", exampleEn: "We won a shiny golden trophy!", exampleVi: "Chúng mình đã giành được chiếc cúp vàng lấp lánh!" },
    ],
  },
  {
    keywords: ["rừng", "rung", "jungle", "forest", "sư tử", "voi", "hổ", "khỉ"],
    englishTitle: "Wild Jungle Friends",
    titleVi: "Khám phá Rừng xanh kỳ thú",
    iconEmoji: "🦁",
    themeColor: "amber",
    words: [
      { word: "Lion", ipa: "/ˈlaɪ.ən/", emoji: "🦁", meaningVi: "Sư tử", exampleEn: "The lion is the king of the jungle.", exampleVi: "Chú sư tử là chúa tể của khu rừng." },
      { word: "Monkey", ipa: "/ˈmʌŋ.ki/", emoji: "🐒", meaningVi: "Chú khỉ", exampleEn: "The clever monkey climbs high trees.", exampleVi: "Chú khỉ thông minh trèo lên cây cao." },
      { word: "Giraffe", ipa: "/dʒɪˈrɑːf/", emoji: "🦒", meaningVi: "Hươu cao cổ", exampleEn: "The giraffe has a very long neck.", exampleVi: "Bạn hươu cao cổ có chiếc cổ thật dài." },
      { word: "Panda", ipa: "/ˈpæn.də/", emoji: "🐼", meaningVi: "Gấu trúc", exampleEn: "The cute panda eats green bamboo.", exampleVi: "Chú gấu trúc đáng yêu ăn tre xanh." },
      { word: "Tiger", ipa: "/ˈtaɪ.ɡər/", emoji: "🐯", meaningVi: "Chú hổ", exampleEn: "The orange tiger has black stripes.", exampleVi: "Chú hổ màu cam có những vằn đen." },
    ],
  },
  {
    keywords: ["biển", "bien", "mùa hè", "mua he", "beach", "summer", "du lịch", "du lich"],
    englishTitle: "Sunny Beach Holiday",
    titleVi: "Mùa hè rực rỡ & Bãi biển xanh",
    iconEmoji: "🏖️",
    themeColor: "orange",
    words: [
      { word: "Beach", ipa: "/biːtʃ/", emoji: "🏖️", meaningVi: "Bãi biển", exampleEn: "Our family goes to the sunny beach.", exampleVi: "Gia đình em đi chơi bãi biển đầy nắng." },
      { word: "Sandcastle", ipa: "/ˈsænd.kɑː.səl/", emoji: "🏰", meaningVi: "Lâu đài cát", exampleEn: "I build a big sandcastle on the sand.", exampleVi: "Bé xây một lâu đài cát lớn trên bãi cát." },
      { word: "Seashell", ipa: "/ˈsiː.ʃel/", emoji: "🐚", meaningVi: "Vỏ sò", exampleEn: "Look at this pretty pink seashell!", exampleVi: "Nhìn chiếc vỏ sò màu hồng xinh đẹp kìa!" },
      { word: "Sunglasses", ipa: "/ˈsʌn.ɡlɑː.sɪz/", emoji: "🕶️", meaningVi: "Kính râm", exampleEn: "Wear sunglasses on a bright day.", exampleVi: "Hãy đeo kính râm vào ngày nắng sáng." },
      { word: "Ice cream", ipa: "/ˌaɪs ˈkriːm/", emoji: "🍦", meaningVi: "Que kem mát", exampleEn: "Sweet ice cream tastes great in summer!", exampleVi: "Kem ngọt ăn vào mùa hè thật tuyệt!" },
    ],
  },
  {
    keywords: ["nhạc", "nhac", "âm nhạc", "am nhac", "music", "hát", "piano", "guitar"],
    englishTitle: "Happy Music Party",
    titleVi: "Bữa tiệc Âm nhạc vui nhộn",
    iconEmoji: "🎵",
    themeColor: "violet",
    words: [
      { word: "Piano", ipa: "/piˈæn.əʊ/", emoji: "🎹", meaningVi: "Đàn piano", exampleEn: "I play a gentle song on the piano.", exampleVi: "Em chơi một bản nhạc dịu êm trên đàn piano." },
      { word: "Guitar", ipa: "/ɡɪˈtɑːr/", emoji: "🎸", meaningVi: "Đàn ghi-ta", exampleEn: "Dad plays the wooden guitar for us.", exampleVi: "Bố đánh đàn ghi-ta gỗ cho cả nhà nghe." },
      { word: "Drum", ipa: "/drʌm/", emoji: "🥁", meaningVi: "Cái trống", exampleEn: "Boom boom goes the fun drum!", exampleVi: "Tùng tùng là tiếng chiếc trống thật vui!" },
      { word: "Song", ipa: "/sɒŋ/", emoji: "🎶", meaningVi: "Bài hát", exampleEn: "Let's sing our favorite English song!", exampleVi: "Cùng hát bài hát tiếng Anh yêu thích nào!" },
      { word: "Microphone", ipa: "/ˈmaɪ.krə.fəʊn/", emoji: "🎤", meaningVi: "Chiếc micro", exampleEn: "Hold the microphone and sing loud!", exampleVi: "Cầm micro và hát thật to nào!" },
    ],
  },
  {
    keywords: ["rau", "củ", "vườn", "vuon", "vegetable", "garden", "cây", "hoa"],
    englishTitle: "Green Garden Veggies",
    titleVi: "Khu vườn Rau củ & Hoa lá",
    iconEmoji: "🥕",
    themeColor: "emerald",
    words: [
      { word: "Carrot", ipa: "/ˈkær.ət/", emoji: "🥕", meaningVi: "Củ cà rốt", exampleEn: "Bunnies love crunchy orange carrots!", exampleVi: "Các bạn thỏ thích củ cà rốt giòn tan!" },
      { word: "Tomato", ipa: "/təˈmɑː.təʊ/", emoji: "🍅", meaningVi: "Quả cà chua", exampleEn: "The round tomato is bright red.", exampleVi: "Quả cà chua tròn có màu đỏ tươi." },
      { word: "Corn", ipa: "/kɔːrn/", emoji: "🌽", meaningVi: "Bắp ngô", exampleEn: "Sweet yellow corn grows tall.", exampleVi: "Những bắp ngô vàng ngọt mọc thật cao." },
      { word: "Broccoli", ipa: "/ˈbrɒk.əl.i/", emoji: "🥦", meaningVi: "Bông cải xanh", exampleEn: "Broccoli looks like a tiny green tree!", exampleVi: "Bông cải xanh trông như một cái cây nhỏ xíu!" },
      { word: "Flower", ipa: "/ˈflaʊ.ər/", emoji: "🌼", meaningVi: "Bông hoa", exampleEn: "Water the flower so it blooms!", exampleVi: "Tưới nước cho bông hoa nở thật đẹp nhé!" },
    ],
  },
];

function slugifyTopic(topic: string): string {
  const clean = topic
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  return `ai-${clean || "bai-hoc"}-${Date.now().toString(36).slice(-4)}`;
}

export function buildQuizFromCards(cards: KidVocabCard[]): KidQuizItem[] {
  const quiz: KidQuizItem[] = [];
  const sampleCount = Math.min(3, cards.length);

  for (let i = 0; i < sampleCount; i += 1) {
    const target = cards[i];
    const distractors = cards.filter((c) => c.id !== target.id).slice(0, 3);
    const options = [target, ...distractors]
      .sort((a, b) => a.word.localeCompare(b.word))
      .map((c) => ({ label: c.word, emoji: c.emoji }));

    if (i % 2 === 0) {
      quiz.push({
        id: `ai-q-${i + 1}`,
        mode: "listen_pick",
        promptVi: "Bé bấm loa nghe và chạm vào hình đúng nhé!",
        audioText: target.word,
        options,
        correctLabel: target.word,
        praiseVi: `Hoan hô! ${target.word} nghĩa là ${target.meaningVi} ${target.emoji}`,
      });
    } else {
      quiz.push({
        id: `ai-q-${i + 1}`,
        mode: "picture_word",
        promptVi: `Hình này (${target.meaningVi}) trong tiếng Anh đọc là gì nhỉ?`,
        visualEmoji: target.emoji,
        options,
        correctLabel: target.word,
        praiseVi: `Siêu giỏi! ${target.word} là ${target.meaningVi} ${target.emoji}`,
      });
    }
  }

  return quiz;
}

export function generateLocalAiKidLesson(
  req: GenerateLessonRequest
): KidLesson {
  const rawTopic = req.topic.trim() || "Khủng long";
  const lower = rawTopic.toLowerCase();
  const stage = req.stage;

  const matched = KIDS_THEME_BANK.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );

  const stageGreeting =
    stage === "preschool"
      ? "Chào bé yêu 3–5 tuổi! Cô Thỏ AI vừa thiết kế bài học thật nhiều hình ảnh dễ thương và giọng đọc chậm cho bé đây:"
      : stage === "primary_1_2"
      ? "Chào bạn nhỏ lớp 1–2! Cô Thỏ AI đã chuẩn bị thẻ từ vựng, truyện kể song ngữ và trò chơi săn sao cho chủ đề bé yêu thích:"
      : "Chào nhà thám hiểm lớp 3–5! Cô Thỏ AI đã tạo bài học có phiên âm IPA, câu ví dụ hoàn chỉnh và thử thách thông minh cho em:";

  if (matched) {
    const vocabCards: KidVocabCard[] = matched.words.map((w, idx) => ({
      ...w,
      id: `ai-v-${idx + 1}`,
      cardBg: CARD_BACKGROUNDS[idx % CARD_BACKGROUNDS.length],
    }));

    const storyLines: KidStoryLine[] = [
      {
        id: "ai-st-1",
        speaker: "Cô Thỏ AI",
        emoji: "🐰",
        en: `Today we explore ${matched.englishTitle}! Look at the ${vocabCards[0].word.toLowerCase()} and the ${vocabCards[1].word.toLowerCase()}.`,
        vi: `Hôm nay chúng mình khám phá ${matched.titleVi}! Nhìn ${vocabCards[0].meaningVi.toLowerCase()} và ${vocabCards[1].meaningVi.toLowerCase()} kìa.`,
      },
      {
        id: "ai-st-2",
        speaker: "Gấu Mật",
        emoji: "🐻",
        en: vocabCards[2].exampleEn,
        vi: vocabCards[2].exampleVi,
      },
      {
        id: "ai-st-3",
        speaker: "Cô Thỏ AI",
        emoji: "🐰",
        en: `${vocabCards[3].exampleEn} Learning English is so much fun!`,
        vi: `${vocabCards[3].exampleVi} Học tiếng Anh thật là vui phải không nào!`,
      },
    ];

    return {
      slug: slugifyTopic(rawTopic),
      title: `${matched.titleVi} (AI)`,
      englishTitle: matched.englishTitle,
      stage,
      topic: rawTopic,
      iconEmoji: matched.iconEmoji,
      themeColor: matched.themeColor,
      durationMinutes: stage === "preschool" ? 5 : 7,
      aiGenerated: true,
      aiSource: "local-ai",
      aiTeacherIntro: `${stageGreeting} "${rawTopic}"!`,
      vocabCards,
      storyLines,
      quiz: buildQuizFromCards(vocabCards),
      createdAt: new Date().toISOString(),
    };
  }

  // Smart fallback for ANY free-form custom topic
  const customCards: KidVocabCard[] = [
    {
      id: "ai-c-1",
      word: "Happy",
      ipa: "/ˈhæp.i/",
      emoji: "😊",
      meaningVi: "Vui vẻ",
      exampleEn: `I am happy to learn about ${rawTopic}!`,
      exampleVi: `Bé rất vui khi học về ${rawTopic}!`,
      cardBg: CARD_BACKGROUNDS[0],
    },
    {
      id: "ai-c-2",
      word: "Friend",
      ipa: "/frend/",
      emoji: "🤝",
      meaningVi: "Người bạn",
      exampleEn: "My friend likes this topic too.",
      exampleVi: "Bạn của bé cũng thích chủ đề này.",
      cardBg: CARD_BACKGROUNDS[1],
    },
    {
      id: "ai-c-3",
      word: "Explore",
      ipa: "/ɪkˈsplɔːr/",
      emoji: "🧭",
      meaningVi: "Khám phá",
      exampleEn: "Let's explore new English words together!",
      exampleVi: "Cùng khám phá các từ tiếng Anh mới nào!",
      cardBg: CARD_BACKGROUNDS[2],
    },
    {
      id: "ai-c-4",
      word: "Wonderful",
      ipa: "/ˈwʌn.də.fəl/",
      emoji: "✨",
      meaningVi: "Tuyệt vời",
      exampleEn: "What a wonderful day to play and learn!",
      exampleVi: "Thật là một ngày tuyệt vời để vừa chơi vừa học!",
      cardBg: CARD_BACKGROUNDS[3],
    },
  ];

  return {
    slug: slugifyTopic(rawTopic),
    title: `Khám phá: ${rawTopic} (AI)`,
    englishTitle: `AI Discovery: ${rawTopic}`,
    stage,
    topic: rawTopic,
    iconEmoji: "✨",
    themeColor: "sky",
    durationMinutes: 6,
    aiGenerated: true,
    aiSource: "local-ai",
    aiTeacherIntro: `${stageGreeting} "${rawTopic}"! Bé hãy chạm từng thẻ hình lớn để nghe giọng đọc thật rõ nhé!`,
    vocabCards: customCards,
    storyLines: [
      {
        id: "ai-cst-1",
        speaker: "Cô Thỏ AI",
        emoji: "🐰",
        en: `Hello little friend! Are you ready to explore ${rawTopic}?`,
        vi: `Chào bạn nhỏ! Bé đã sẵn sàng khám phá "${rawTopic}" chưa nào?`,
      },
      {
        id: "ai-cst-2",
        speaker: "Gấu Mật",
        emoji: "🐻",
        en: "Yes! I feel so happy and excited today.",
        vi: "Dạ rồi! Hôm nay bé thấy thật vui và hào hứng.",
      },
      {
        id: "ai-cst-3",
        speaker: "Cô Thỏ AI",
        emoji: "🐰",
        en: "Let's tap every card and earn three shiny gold stars!",
        vi: "Hãy chạm từng thẻ để nghe và rinh trọn 3 ngôi sao vàng lấp lánh nhé!",
      },
    ],
    quiz: buildQuizFromCards(customCards),
    createdAt: new Date().toISOString(),
  };
}
