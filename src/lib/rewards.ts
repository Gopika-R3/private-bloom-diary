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

// Streak milestone chests — expanded
export const STREAK_CHESTS: Chest[] = [
  { day: 1,   emoji: "🌱", title: "First Step",         reward: "Welcome gem",                itemType: "badge",         itemId: "first_step" },
  { day: 2,   emoji: "🌿", title: "Coming Back",        reward: "+5 gems",                    itemType: "badge",         itemId: "coming_back" },
  { day: 3,   emoji: "🧊", title: "Streak Freeze",      reward: "1× Streak Freeze",           itemType: "streak_freeze", itemId: "freeze_v1" },
  { day: 5,   emoji: "🍃", title: "Habit Forming",      reward: "Forest theme",               itemType: "theme",         itemId: "forest" },
  { day: 7,   emoji: "🌸", title: "Sakura Theme",       reward: "Pink blossom theme",         itemType: "theme",         itemId: "sakura" },
  { day: 10,  emoji: "🪷", title: "Ten Days",           reward: "Lotus frame",                itemType: "frame",         itemId: "lotus" },
  { day: 14,  emoji: "🦋", title: "Butterfly Frame",    reward: "Profile frame",              itemType: "frame",         itemId: "butterfly" },
  { day: 21,  emoji: "🌻", title: "Three Weeks",        reward: "Sunflower badge",            itemType: "badge",         itemId: "sunflower" },
  { day: 30,  emoji: "🌙", title: "Midnight Theme",     reward: "Dreamy night theme",         itemType: "theme",         itemId: "midnight" },
  { day: 50,  emoji: "🦄", title: "Sticker Pack",       reward: "Magical mood stickers",      itemType: "sticker_pack",  itemId: "magical" },
  { day: 60,  emoji: "🎐", title: "Sixty Days",         reward: "+2 Streak Freezes",          itemType: "streak_freeze", itemId: "freeze_v2" },
  { day: 75,  emoji: "🍂", title: "Autumn Theme",       reward: "Cozy autumn theme",          itemType: "theme",         itemId: "autumn" },
  { day: 100, emoji: "🌟", title: "Centurion Badge",    reward: "Permanent profile badge",    itemType: "badge",         itemId: "centurion" },
  { day: 150, emoji: "🔥", title: "Phoenix Frame",      reward: "Phoenix profile frame",      itemType: "frame",         itemId: "phoenix" },
  { day: 200, emoji: "🌈", title: "Aurora Theme",       reward: "Northern lights theme",      itemType: "theme",         itemId: "aurora" },
  { day: 250, emoji: "🌌", title: "Galaxy Pack",        reward: "Galaxy sticker pack",        itemType: "sticker_pack",  itemId: "galaxy" },
  { day: 365, emoji: "👑", title: "Streak Society",     reward: "Legendary crown badge",      itemType: "badge",         itemId: "streak_society" },
];

export const getNextChest = (currentStreak: number): Chest | null => {
  return STREAK_CHESTS.find((c) => c.day > currentStreak) || null;
};

export const getUnlockedChests = (currentStreak: number): Chest[] => {
  return STREAK_CHESTS.filter((c) => c.day <= currentStreak);
};

// Daily quest catalog — 3 are seeded each day
export type QuestDef = {
  key: string;
  emoji: string;
  title: string;
  target: number;
  xp: number;
  gems: number;
};

export const QUEST_CATALOG: QuestDef[] = [
  { key: "write_entry",    emoji: "✍️", title: "Write a journal entry", target: 1, xp: 15, gems: 2 },
  { key: "post_photo",     emoji: "📸", title: "Share a photo",         target: 1, xp: 10, gems: 1 },
  { key: "goal_checkin",   emoji: "🎯", title: "Check in to a goal",    target: 1, xp: 15, gems: 2 },
  { key: "message_friend", emoji: "💬", title: "Message a friend",      target: 1, xp: 10, gems: 1 },
];

// Pick 3 quests for the given date (deterministic per user+date)
export const pickDailyQuests = (seed: string): QuestDef[] => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const pool = [...QUEST_CATALOG];
  const picks: QuestDef[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = (h + i * 7) % pool.length;
    picks.push(pool.splice(idx, 1)[0]);
  }
  return picks;
};

// XP earned from various actions
export const XP_REWARDS = {
  ENTRY: 10,
  DAILY_PROMPT: 15,
  STREAK_DAY: 5,
  QUEST_BONUS: 25,
  QUEST_BONUS_GEMS: 5,
};
