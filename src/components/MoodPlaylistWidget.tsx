import { Music, ExternalLink } from "lucide-react";
import { useMoodStats } from "@/hooks/useEntries";
import { playlistFor } from "@/lib/moodPlaylists";

const MoodPlaylistWidget = () => {
  const { data } = useMoodStats();
  // Find most recent mood
  const lastMood = data?.entries?.length
    ? (data.entries[data.entries.length - 1] as any).mood
    : null;
  const p = playlistFor(lastMood);

  return (
    <div className={`rounded-3xl p-5 bg-gradient-to-br ${p.gradient} shadow-soft animate-fade-in-up relative overflow-hidden`}>
      <div className="absolute -top-6 -right-6 text-7xl opacity-30 select-none pointer-events-none">
        {p.emoji}
      </div>
      <div className="flex items-center gap-2 text-foreground/70 mb-1">
        <Music className="w-3.5 h-3.5" />
        <p className="text-[10px] uppercase tracking-wider font-semibold">Today's vibe</p>
      </div>
      <p className="font-display text-xl font-bold text-foreground">{p.title}</p>
      <p className="text-xs text-foreground/70 mt-0.5">{p.vibe}</p>
      <div className="flex gap-2 mt-3">
        <a
          href={p.spotify}
          target="_blank"
          rel="noreferrer"
          className="px-3 py-1.5 rounded-full bg-white/70 backdrop-blur text-xs font-medium text-foreground hover:bg-white transition-all flex items-center gap-1"
        >
          Spotify <ExternalLink className="w-3 h-3" />
        </a>
        <a
          href={p.youtube}
          target="_blank"
          rel="noreferrer"
          className="px-3 py-1.5 rounded-full bg-white/70 backdrop-blur text-xs font-medium text-foreground hover:bg-white transition-all flex items-center gap-1"
        >
          YouTube <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};

export default MoodPlaylistWidget;