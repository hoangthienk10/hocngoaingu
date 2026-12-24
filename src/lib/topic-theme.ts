export interface TopicThemeStyles {
  badge: string;
  iconBg: string;
  iconText: string;
  gradient: string;
  progressBar: string;
  primaryButton: string;
  softBg: string;
  ring: string;
  borderAccent: string;
}

const THEME_MAP: Record<string, TopicThemeStyles> = {
  indigo: {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    iconBg: "bg-indigo-100",
    iconText: "text-indigo-600",
    gradient: "from-indigo-500 to-blue-600",
    progressBar: "bg-indigo-600",
    primaryButton: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200/70",
    softBg: "bg-indigo-50/70",
    ring: "ring-indigo-500/20",
    borderAccent: "hover:border-indigo-300",
  },
  violet: {
    badge: "bg-violet-50 text-violet-700 border-violet-200/80",
    iconBg: "bg-violet-100",
    iconText: "text-violet-600",
    gradient: "from-violet-500 to-purple-600",
    progressBar: "bg-violet-600",
    primaryButton: "bg-violet-600 hover:bg-violet-700 text-white shadow-violet-200/70",
    softBg: "bg-violet-50/70",
    ring: "ring-violet-500/20",
    borderAccent: "hover:border-violet-300",
  },
  emerald: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    iconBg: "bg-emerald-100",
    iconText: "text-emerald-600",
    gradient: "from-emerald-500 to-teal-600",
    progressBar: "bg-emerald-600",
    primaryButton: "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200/70",
    softBg: "bg-emerald-50/70",
    ring: "ring-emerald-500/20",
    borderAccent: "hover:border-emerald-300",
  },
  amber: {
    badge: "bg-amber-50 text-amber-700 border-amber-200/80",
    iconBg: "bg-amber-100",
    iconText: "text-amber-600",
    gradient: "from-amber-500 to-orange-600",
    progressBar: "bg-amber-500",
    primaryButton: "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-200/70",
    softBg: "bg-amber-50/70",
    ring: "ring-amber-500/20",
    borderAccent: "hover:border-amber-300",
  },
  rose: {
    badge: "bg-rose-50 text-rose-700 border-rose-200/80",
    iconBg: "bg-rose-100",
    iconText: "text-rose-600",
    gradient: "from-rose-500 to-pink-600",
    progressBar: "bg-rose-600",
    primaryButton: "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-200/70",
    softBg: "bg-rose-50/70",
    ring: "ring-rose-500/20",
    borderAccent: "hover:border-rose-300",
  },
  sky: {
    badge: "bg-sky-50 text-sky-700 border-sky-200/80",
    iconBg: "bg-sky-100",
    iconText: "text-sky-600",
    gradient: "from-sky-500 to-cyan-600",
    progressBar: "bg-sky-600",
    primaryButton: "bg-sky-600 hover:bg-sky-700 text-white shadow-sky-200/70",
    softBg: "bg-sky-50/70",
    ring: "ring-sky-500/20",
    borderAccent: "hover:border-sky-300",
  },
};

export function getTopicTheme(color: string): TopicThemeStyles {
  return THEME_MAP[color] ?? THEME_MAP.indigo;
}
