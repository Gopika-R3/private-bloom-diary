// Creative journal themes (paper looks) and prompted templates

export type JournalTheme = {
  id: string;
  name: string;
  emoji: string;
  // Tailwind classes for the themed paper
  paperClass: string;
  // Font family class for body text
  fontClass: string;
  // Text color class
  textClass: string;
  // Optional overlay style (CSS background-image for textures)
  overlay?: string;
};

export const JOURNAL_THEMES: JournalTheme[] = [
  {
    id: "kraft",
    name: "Kraft Paper",
    emoji: "📜",
    paperClass: "bg-gradient-to-br from-amber-100 to-amber-200",
    fontClass: "font-serif",
    textClass: "text-amber-950",
  },
  {
    id: "vintage",
    name: "Vintage Linen",
    emoji: "🕰️",
    paperClass: "bg-gradient-to-br from-stone-100 to-stone-200",
    fontClass: "font-serif italic",
    textClass: "text-stone-800",
  },
  {
    id: "watercolor",
    name: "Watercolor Blush",
    emoji: "🌷",
    paperClass: "bg-gradient-to-br from-rose-100 via-pink-100 to-orange-100",
    fontClass: "font-display",
    textClass: "text-rose-950",
  },
  {
    id: "starry",
    name: "Starry Night",
    emoji: "🌌",
    paperClass: "bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900",
    fontClass: "font-display",
    textClass: "text-indigo-50",
  },
  {
    id: "sakura",
    name: "Sakura",
    emoji: "🌸",
    paperClass: "bg-gradient-to-br from-pink-100 via-rose-50 to-pink-200",
    fontClass: "font-display italic",
    textClass: "text-pink-950",
  },
  {
    id: "ocean",
    name: "Ocean Calm",
    emoji: "🌊",
    paperClass: "bg-gradient-to-br from-sky-100 via-cyan-100 to-blue-200",
    fontClass: "font-body",
    textClass: "text-sky-950",
  },
  {
    id: "forest",
    name: "Forest Mist",
    emoji: "🌲",
    paperClass: "bg-gradient-to-br from-emerald-100 via-green-100 to-teal-200",
    fontClass: "font-serif",
    textClass: "text-emerald-950",
  },
  {
    id: "sunset",
    name: "Sunset Glow",
    emoji: "🌅",
    paperClass: "bg-gradient-to-br from-orange-200 via-rose-200 to-purple-200",
    fontClass: "font-display",
    textClass: "text-orange-950",
  },
];

export type JournalTemplate = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  prompts: string[]; // shown as faded placeholder paragraphs
};

export const JOURNAL_TEMPLATES: JournalTemplate[] = [
  {
    id: "blank",
    name: "Free Write",
    emoji: "✍️",
    description: "Just you and the page",
    prompts: ["Write whatever wants to come out today..."],
  },
  {
    id: "gratitude",
    name: "Gratitude",
    emoji: "🙏",
    description: "Three things you're thankful for",
    prompts: [
      "Today I am grateful for...",
      "A person who made me smile...",
      "A small moment I want to remember...",
    ],
  },
  {
    id: "dream",
    name: "Dream",
    emoji: "🌙",
    description: "Capture last night's dream",
    prompts: [
      "In my dream...",
      "How it made me feel...",
      "What it might mean to me...",
    ],
  },
  {
    id: "letter",
    name: "Letter to Self",
    emoji: "💌",
    description: "Write to your future or past self",
    prompts: [
      "Dear me,",
      "What I want you to know...",
      "What I'm proud of you for...",
    ],
  },
  {
    id: "reflection",
    name: "Reflection",
    emoji: "🪞",
    description: "End-of-day check-in",
    prompts: [
      "How my day really felt...",
      "What surprised me...",
      "One thing I learned about myself...",
    ],
  },
  {
    id: "travel",
    name: "Travel",
    emoji: "✈️",
    description: "A place, a moment",
    prompts: [
      "Where I am...",
      "What I see, hear, smell...",
      "How this place is changing me...",
    ],
  },
  {
    id: "vision",
    name: "Goal Vision",
    emoji: "🎯",
    description: "Picture what you want",
    prompts: [
      "What I'm working toward...",
      "Why it matters to me...",
      "The very next tiny step...",
    ],
  },
  {
    id: "lesson",
    name: "Lesson Learned",
    emoji: "💡",
    description: "Wisdom from today",
    prompts: [
      "Something didn't go as planned...",
      "What it taught me...",
      "How I'll carry this forward...",
    ],
  },
];

export const getTheme = (id?: string | null) =>
  JOURNAL_THEMES.find((t) => t.id === id) || JOURNAL_THEMES[0];

export const getTemplate = (id?: string | null) =>
  JOURNAL_TEMPLATES.find((t) => t.id === id) || JOURNAL_TEMPLATES[0];

// Encode/decode theme + template into the entry tags array
export const encodeJournalTags = (themeId: string, templateId: string, extra: string[] = []) =>
  [`theme:${themeId}`, `template:${templateId}`, ...extra];

export const decodeJournalTags = (tags?: string[] | null) => {
  const t = tags || [];
  const themeTag = t.find((x) => x.startsWith("theme:"));
  const templateTag = t.find((x) => x.startsWith("template:"));
  return {
    themeId: themeTag?.slice(6) || "kraft",
    templateId: templateTag?.slice(9) || "blank",
    extra: t.filter((x) => !x.startsWith("theme:") && !x.startsWith("template:")),
  };
};
