export type ProfileQuestion = {
  key: string;
  label: string;
  emoji: string;
  placeholder: string;
  type: "text" | "textarea" | "date" | "select";
  options?: string[];
};

export type ProfileSection = {
  id: string;
  title: string;
  emoji: string;
  description: string;
  questions: ProfileQuestion[];
};

export const PROFILE_SECTIONS: ProfileSection[] = [
  {
    id: "essentials",
    title: "The Essentials",
    emoji: "🌱",
    description: "The basics of you",
    questions: [
      { key: "birthday", label: "Your birthday", emoji: "🎂", placeholder: "YYYY-MM-DD", type: "date" },
      { key: "pronouns", label: "Pronouns", emoji: "💬", placeholder: "she/her, they/them...", type: "text" },
      { key: "location", label: "Where you call home", emoji: "📍", placeholder: "Optional — city, country", type: "text" },
      { key: "zodiac", label: "Your zodiac sign", emoji: "♈", placeholder: "e.g. Pisces", type: "select",
        options: ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"] },
      { key: "dreams", label: "Your dreams & aspirations", emoji: "🌙", placeholder: "What are you reaching for?", type: "textarea" },
      { key: "favorite_quote", label: "A quote you live by", emoji: "✨", placeholder: '"..."', type: "textarea" },
    ],
  },
  {
    id: "personality",
    title: "Your Personality",
    emoji: "🌸",
    description: "What makes you, you",
    questions: [
      { key: "love_language", label: "Your love language", emoji: "💖", placeholder: "Words, touch, time, gifts, acts...", type: "select",
        options: ["Words of Affirmation","Quality Time","Physical Touch","Acts of Service","Receiving Gifts"] },
      { key: "comfort_food", label: "Your comfort food", emoji: "🍜", placeholder: "What heals you?", type: "text" },
      { key: "favorite_season", label: "Favorite season", emoji: "🍂", placeholder: "Spring, summer, fall, winter", type: "select",
        options: ["Spring","Summer","Fall","Winter"] },
      { key: "music_mood", label: "Your music mood", emoji: "🎧", placeholder: "Lo-fi, indie, k-pop, classical...", type: "text" },
      { key: "biggest_fear", label: "A fear you carry", emoji: "🌊", placeholder: "Be gentle with yourself", type: "textarea" },
      { key: "happy_place", label: "Your happy place", emoji: "🌅", placeholder: "Where do you feel most you?", type: "textarea" },
    ],
  },
  {
    id: "deep",
    title: "Deep Dive",
    emoji: "🌌",
    description: "The heart of you",
    questions: [
      { key: "core_values", label: "Your core values", emoji: "💎", placeholder: "Honesty, freedom, kindness...", type: "textarea" },
      { key: "life_goals", label: "Life goals", emoji: "🎯", placeholder: "Where are you headed?", type: "textarea" },
      { key: "what_makes_cry", label: "What makes you cry", emoji: "💧", placeholder: "Sad films? Sunsets? Goodbyes?", type: "textarea" },
      { key: "what_makes_laugh", label: "What makes you laugh", emoji: "🌻", placeholder: "Your favorite kind of joy", type: "textarea" },
      { key: "ideal_day", label: "Your ideal day", emoji: "🌞", placeholder: "Walk me through it...", type: "textarea" },
      { key: "childhood_memory", label: "A treasured childhood memory", emoji: "🧸", placeholder: "Something soft", type: "textarea" },
      { key: "biggest_lesson", label: "Biggest life lesson", emoji: "📖", placeholder: "Something life taught you", type: "textarea" },
      { key: "secret_talent", label: "A secret talent", emoji: "🎭", placeholder: "Something only some know", type: "text" },
      { key: "dream_travel", label: "Where you dream of going", emoji: "✈️", placeholder: "A place that calls you", type: "text" },
      { key: "future_self", label: "A message to your future self", emoji: "💌", placeholder: "What do you want to remember?", type: "textarea" },
    ],
  },
];

export const TOTAL_QUESTIONS = PROFILE_SECTIONS.reduce((acc, s) => acc + s.questions.length, 0);

export const calcProfileCompletion = (answers: Record<string, string> | null | undefined): number => {
  if (!answers) return 0;
  const filled = Object.values(answers).filter((v) => v && String(v).trim().length > 0).length;
  return Math.round((filled / TOTAL_QUESTIONS) * 100);
};
