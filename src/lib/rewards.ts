// Duolingo-inspired reward system

export type LeagueTier = "bronze" | "silver" | "gold" | "sapphire" | "ruby" | "diamond";

export const LEAGUES: { id: LeagueTier; name: string; emoji: string; minXp: number; color: string }[] = [
  { id: "bronze",   name: "Bronze",   emoji: "🥉", minXp: 0,    color: "from-amber-700 to-amber-500" },
  { id: "silver",   name: "Silver",   emoji: "🥈", minXp: 100,  color: "from-slate-400 to-slate-200" },
  { id: "gold",     name: "Gold",     emoji: "🥇", minXp: 300,  color: "from-yellow-400 to-amber-300" },
  { id: "sapphire", name: "Sapphire", emoji: "💎", minXp: 700,  color: "from-blue-500 to-cyan-300" },
  { id: "ruby",     name: "Ruby",     emoji: "❤️‍🔥", minXp: 1500, color: "from-rose-500 to-pink-300" },
  { id: "diamond",  name: "Diamond",  emoji: "💠", minXp: 3000, color: "from-violet-500 to-fuchsia-300" },
];

export const getLeagueForXp = (weekXp: number): LeagueTier => {
  let current: LeagueTier = "bronze";
  for (const l of LEAGUES) {
    if (weekXp >= l.minXp) current = l.id;
  }
  return current;
};

export type Chest = {
  day: number;
  emoji: string;
  title: string;
  reward: string;
  itemType: "streak_freeze" | "theme" | "frame" | "sticker_pack" | "badge";
  itemId: string;
};

// Streak milestone chests (Duolingo-style)
export const STREAK_CHESTS: Chest[] = [
  { day: 3,   emoji: "🧊", title: "Streak Freeze",      reward: "1× Streak Freeze",         itemType: "streak_freeze", itemId: "freeze_v1" },
  { day: 7,   emoji: "🌸", title: "Sakura Theme",       reward: "Pink blossom theme",        itemType: "theme",         itemId: "sakura" },
  { day: 14,  emoji: "🦋", title: "Butterfly Frame",    reward: "Profile frame",             itemType: "frame",         itemId: "butterfly" },
  { day: 30,  emoji: "🌙", title: "Midnight Theme",     reward: "Dreamy night theme",        itemType: "theme",         itemId: "midnight" },
  { day: 50,  emoji: "🦄", title: "Sticker Pack",       reward: "Magical mood stickers",     itemType: "sticker_pack",  itemId: "magical" },
  { day: 100, emoji: "🌟", title: "Centurion Badge",    reward: "Permanent profile badge",   itemType: "badge",         itemId: "centurion" },
  { day: 200, emoji: "🌈", title: "Aurora Theme",       reward: "Northern lights theme",     itemType: "theme",         itemId: "aurora" },
  { day: 365, emoji: "👑", title: "Streak Society",     reward: "Legendary crown badge",     itemType: "badge",         itemId: "streak_society" },
];

export const getNextChest = (currentStreak: number): Chest | null => {
  return STREAK_CHESTS.find((c) => c.day > currentStreak) || null;
};

export const getUnlockedChests = (currentStreak: number): Chest[] => {
  return STREAK_CHESTS.filter((c) => c.day <= currentStreak);
};

// XP earned from various actions
export const XP_REWARDS = {
  ENTRY: 10,
  DAILY_PROMPT: 15,
  MOOD_LOG: 5,
  STORY: 8,
  STREAK_DAY: 5, // bonus per consecutive day
};
