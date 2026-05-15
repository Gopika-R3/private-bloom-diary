// Cozy emoji set, sticker packs, and chat themes (no external deps).

export const EMOJI_GROUPS: { label: string; emojis: string[] }[] = [
  {
    label: "Smileys",
    emojis: "😀 😁 😂 🤣 😊 😍 🥰 😘 😎 🤗 🤔 😴 😌 🙃 😇 🥺 😢 😭 😤 😅 🤤 🥳 🤩 😏".split(" "),
  },
  {
    label: "Hearts",
    emojis: "❤️ 🧡 💛 💚 💙 💜 🤍 🖤 🤎 💖 💗 💕 💞 💓 💘 💝 💟 ♥️".split(" "),
  },
  {
    label: "Hands",
    emojis: "👍 👎 👏 🙌 👋 🤝 🙏 ✌️ 🤞 🤟 🫶 🤲 💪 👊 ✊ ☝️".split(" "),
  },
  {
    label: "Nature",
    emojis: "🌸 🌷 🌹 🌻 🌼 🌺 🍀 🌿 🍃 🌱 🌳 🌲 🌴 🍄 ⭐ 🌟 ✨ 💫 🌙 ☀️ 🌈 ❄️ ☁️ 🌊".split(" "),
  },
  {
    label: "Food",
    emojis: "☕ 🍵 🍰 🧁 🍪 🍩 🍓 🍒 🍑 🥐 🍞 🍕 🍔 🍜 🍣 🍫 🍦 🍯 🥑".split(" "),
  },
  {
    label: "Activities",
    emojis: "📔 📖 ✏️ 🖋️ 🎨 🎵 🎶 🎧 📷 🎬 🎮 🏞️ 🧘 💤 🛁 🌌".split(" "),
  },
];

export type StickerPack = {
  id: string;
  name: string;
  stickers: { id: string; emoji: string; bg: string; label: string }[];
};

export const STICKER_PACKS: StickerPack[] = [
  {
    id: "cozy",
    name: "Cozy Vibes",
    stickers: [
      { id: "c1", emoji: "🫖", bg: "from-amber-200 to-rose-200", label: "Tea time" },
      { id: "c2", emoji: "🕯️", bg: "from-orange-200 to-amber-200", label: "Cozy" },
      { id: "c3", emoji: "📖", bg: "from-stone-200 to-amber-100", label: "Reading" },
      { id: "c4", emoji: "🌧️", bg: "from-sky-200 to-indigo-200", label: "Rainy day" },
      { id: "c5", emoji: "🛌", bg: "from-purple-200 to-pink-200", label: "Resting" },
      { id: "c6", emoji: "☕", bg: "from-amber-300 to-orange-200", label: "Coffee" },
    ],
  },
  {
    id: "moods",
    name: "Soft Moods",
    stickers: [
      { id: "m1", emoji: "🥺", bg: "from-pink-200 to-rose-200", label: "Soft" },
      { id: "m2", emoji: "🤍", bg: "from-rose-100 to-pink-100", label: "Pure love" },
      { id: "m3", emoji: "✨", bg: "from-yellow-200 to-amber-200", label: "Sparkle" },
      { id: "m4", emoji: "💌", bg: "from-rose-200 to-red-200", label: "Letter" },
      { id: "m5", emoji: "🌙", bg: "from-indigo-200 to-purple-300", label: "Dreamy" },
      { id: "m6", emoji: "🦋", bg: "from-sky-200 to-violet-200", label: "Free" },
    ],
  },
  {
    id: "love",
    name: "Lots of Love",
    stickers: [
      { id: "l1", emoji: "💖", bg: "from-pink-300 to-rose-300", label: "Sparkle love" },
      { id: "l2", emoji: "🥰", bg: "from-rose-200 to-pink-300", label: "Adore" },
      { id: "l3", emoji: "🌹", bg: "from-red-200 to-rose-300", label: "Rose" },
      { id: "l4", emoji: "😘", bg: "from-pink-200 to-fuchsia-200", label: "Kiss" },
      { id: "l5", emoji: "💝", bg: "from-rose-300 to-pink-200", label: "Gift" },
      { id: "l6", emoji: "🫶", bg: "from-rose-100 to-amber-100", label: "Hold dear" },
    ],
  },
];

export type ChatTheme = {
  id: string;
  name: string;
  bgClass: string;
  bubbleMineClass: string;
  bubbleTheirsClass: string;
};

export const CHAT_THEMES: ChatTheme[] = [
  {
    id: "watercolor",
    name: "Watercolor",
    bgClass: "bg-gradient-to-b from-rose-50 via-amber-50 to-purple-50",
    bubbleMineClass: "gradient-sunset text-primary-foreground shadow-soft",
    bubbleTheirsClass: "bg-white/80 backdrop-blur text-foreground border border-rose-100",
  },
  {
    id: "sunset",
    name: "Sunset",
    bgClass: "bg-gradient-to-b from-orange-100 via-rose-100 to-purple-200",
    bubbleMineClass: "bg-gradient-to-r from-orange-400 to-rose-400 text-white shadow-soft",
    bubbleTheirsClass: "bg-white/85 backdrop-blur text-foreground border border-orange-100",
  },
  {
    id: "night",
    name: "Starry Night",
    bgClass: "bg-gradient-to-b from-indigo-900 via-purple-900 to-slate-900",
    bubbleMineClass: "bg-gradient-to-r from-indigo-400 to-purple-400 text-white shadow-soft",
    bubbleTheirsClass: "bg-white/10 backdrop-blur text-indigo-50 border border-white/10",
  },
  {
    id: "paper",
    name: "Paper",
    bgClass: "bg-gradient-to-b from-stone-50 to-stone-100",
    bubbleMineClass: "bg-stone-800 text-stone-50 shadow-soft",
    bubbleTheirsClass: "bg-white text-stone-800 border border-stone-200",
  },
  {
    id: "ocean",
    name: "Ocean",
    bgClass: "bg-gradient-to-b from-sky-100 via-cyan-100 to-blue-200",
    bubbleMineClass: "bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-soft",
    bubbleTheirsClass: "bg-white/85 backdrop-blur text-foreground border border-sky-100",
  },
  {
    id: "sage",
    name: "Forest Sage",
    bgClass: "bg-gradient-to-b from-emerald-50 via-teal-50 to-green-100",
    bubbleMineClass: "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-soft",
    bubbleTheirsClass: "bg-white/85 backdrop-blur text-foreground border border-emerald-100",
  },
];

export const getChatTheme = (id?: string | null): ChatTheme =>
  CHAT_THEMES.find((t) => t.id === id) || CHAT_THEMES[0];

// --- Tenor proxied via our edge function (TENOR_API_KEY lives server-side) ---
import { supabase } from "@/integrations/supabase/client";

export type TenorGif = { id: string; preview: string; full: string; alt: string };

export const searchGifs = async (query: string, limit = 24): Promise<TenorGif[]> => {
  try {
    const { data, error } = await supabase.functions.invoke("tenor-search", {
      body: null,
      method: "GET" as any,
    } as any).catch(() => ({ data: null, error: new Error("invoke failed") } as any));
    // supabase.functions.invoke doesn't easily pass query params, so call by URL instead:
    const projectRef = (import.meta as any).env?.VITE_SUPABASE_PROJECT_ID || "";
    const base = (import.meta as any).env?.VITE_SUPABASE_URL || `https://${projectRef}.supabase.co`;
    const url = `${base}/functions/v1/tenor-search?q=${encodeURIComponent(query.trim())}&limit=${limit}`;
    const anon = (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY || "";
    const res = await fetch(url, {
      headers: anon ? { Authorization: `Bearer ${anon}`, apikey: anon } : {},
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.results as TenorGif[]) || [];
  } catch {
    return [];
  }
};