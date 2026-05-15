export type MoodPlaylist = {
  mood: string;
  emoji: string;
  title: string;
  vibe: string;
  gradient: string;
  spotify: string; // search url
  youtube: string;
};

export const MOOD_PLAYLISTS: Record<string, MoodPlaylist> = {
  happy: {
    mood: "happy", emoji: "☀️", title: "Sunlit Mornings",
    vibe: "Warm acoustic & feel-good indie",
    gradient: "from-amber-200 via-rose-200 to-pink-200",
    spotify: "https://open.spotify.com/search/happy%20acoustic%20playlist",
    youtube: "https://www.youtube.com/results?search_query=happy+acoustic+playlist",
  },
  calm: {
    mood: "calm", emoji: "🌿", title: "Gentle Hours",
    vibe: "Lo-fi piano & soft ambient",
    gradient: "from-emerald-100 via-sky-100 to-violet-100",
    spotify: "https://open.spotify.com/search/calm%20lofi%20piano",
    youtube: "https://www.youtube.com/results?search_query=calm+lofi+piano",
  },
  sad: {
    mood: "sad", emoji: "🌧️", title: "Soft Rain Window",
    vibe: "Quiet ballads to feel through it",
    gradient: "from-slate-200 via-blue-200 to-indigo-200",
    spotify: "https://open.spotify.com/search/sad%20rainy%20day%20playlist",
    youtube: "https://www.youtube.com/results?search_query=sad+rainy+day+playlist",
  },
  anxious: {
    mood: "anxious", emoji: "🫧", title: "Slow Breath",
    vibe: "Binaural & calming nature",
    gradient: "from-cyan-100 via-teal-100 to-emerald-100",
    spotify: "https://open.spotify.com/search/anxiety%20relief%20calm",
    youtube: "https://www.youtube.com/results?search_query=anxiety+relief+calm+music",
  },
  energetic: {
    mood: "energetic", emoji: "⚡", title: "Bright Spark",
    vibe: "Upbeat pop & dance",
    gradient: "from-fuchsia-200 via-orange-200 to-yellow-200",
    spotify: "https://open.spotify.com/search/upbeat%20energy%20pop",
    youtube: "https://www.youtube.com/results?search_query=upbeat+energy+pop",
  },
  reflective: {
    mood: "reflective", emoji: "🌙", title: "Late Lantern",
    vibe: "Dreamy strings & soft vocals",
    gradient: "from-violet-200 via-purple-200 to-indigo-200",
    spotify: "https://open.spotify.com/search/reflective%20dreamy%20playlist",
    youtube: "https://www.youtube.com/results?search_query=reflective+dreamy+playlist",
  },
};

export const playlistFor = (mood?: string | null): MoodPlaylist => {
  if (!mood) return MOOD_PLAYLISTS.calm;
  const k = mood.toLowerCase();
  return MOOD_PLAYLISTS[k] || MOOD_PLAYLISTS.calm;
};