import { useState } from "react";
import { Image, Film, Heart, Star, X, Play, Plus } from "lucide-react";
import { useEntries, useMediaEntries, useFavoriteEntries, useOnThisDay, useToggleFavorite } from "@/hooks/useEntries";
import { formatDistanceToNow } from "date-fns";
import JournalComposer from "./JournalComposer";

const typeEmoji: Record<string, string> = {
  stories: "📖", thoughts: "💭", mood: "🌈", quotes: "✨",
  dreams: "🌙", highlights: "☀️", lows: "🌧️", posts: "🦋",
};

const GalleryView = () => {
  const { data: posts } = useEntries("posts");
  const { data: mediaEntries, isLoading } = useMediaEntries();
  const { data: favorites } = useFavoriteEntries();
  const { data: onThisDay } = useOnThisDay();
  const toggleFavorite = useToggleFavorite();
  const [activeFilter, setActiveFilter] = useState<"all" | "photos" | "videos" | "favorites">("all");
  const [lightboxEntry, setLightboxEntry] = useState<any>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  const postMedia = (mediaEntries || []).filter((e) => e.entry_type === "posts");
  const postFavorites = (favorites || []).filter((e) => e.entry_type === "posts");

  const filteredEntries =
    activeFilter === "favorites" ? postFavorites :
    activeFilter === "photos" ? postMedia.filter(e => e.media_type === "image") :
    activeFilter === "videos" ? postMedia.filter(e => e.media_type === "video") :
    posts || [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-foreground">Posts</h2>
          <p className="text-muted-foreground text-sm">Photos, videos, notes, GIFs, stickers — anything</p>
        </div>
        <button
          onClick={() => setComposerOpen(true)}
          className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* On This Day */}
      {onThisDay && onThisDay.length > 0 && (
        <div className="gradient-warm rounded-2xl p-5 shadow-soft space-y-3">
          <p className="text-xs font-medium text-muted-foreground">📅 On This Day</p>
          {onThisDay.slice(0, 2).map((entry) => (
            <div key={entry.id} className="flex items-start gap-3">
              <span className="text-lg">{typeEmoji[entry.entry_type] || "📝"}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground line-clamp-2">{entry.content}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(entry.created_at).getFullYear()}
                </p>
              </div>
              {entry.media_url && entry.media_type === "image" && (
                <img src={entry.media_url} alt="" className="w-12 h-12 rounded-lg object-cover" />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2">
        {([
          { key: "all", label: "All", icon: Image },
          { key: "photos", label: "Photos", icon: Image },
          { key: "videos", label: "Videos", icon: Film },
          { key: "favorites", label: "Favorites", icon: Heart },
        ] as const).map((f) => (
          <button
            key={f.key}
            onClick={() => setActiveFilter(f.key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-all
              ${activeFilter === f.key
                ? "gradient-sunset text-primary-foreground shadow-soft"
                : "glass border border-border/50 text-muted-foreground hover:text-foreground"
              }`}
          >
            <f.icon className="w-3.5 h-3.5" />
            {f.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-square rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filteredEntries.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {filteredEntries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => setLightboxEntry(entry)}
              className="relative aspect-square rounded-xl overflow-hidden group bg-muted/40 p-2 text-left"
            >
              {entry.media_url && entry.media_type === "video" ? (
                <>
                  <video src={entry.media_url!} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-foreground/20">
                    <Play className="w-8 h-8 text-background fill-background/80" />
                  </div>
                </>
              ) : entry.media_url ? (
                <img src={entry.media_url!} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="h-full flex flex-col justify-between p-2">
                  <p className="font-display text-sm font-semibold text-foreground line-clamp-2">{entry.title || "Post"}</p>
                  <p className="text-xs text-muted-foreground line-clamp-5 whitespace-pre-wrap">{entry.content}</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              {entry.is_favorite && (
                <Heart className="absolute top-2 right-2 w-4 h-4 text-primary fill-primary" />
              )}
            </button>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <Image className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground font-display text-lg">No memories yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Add photos & videos to your entries to see them here
          </p>
        </div>
      )}

      {/* Lightbox */}
      {lightboxEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/80 backdrop-blur-md">
          <button
            onClick={() => setLightboxEntry(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-background/20 text-background hover:bg-background/40 transition-colors z-10"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="max-w-lg w-full mx-4 space-y-4">
            {lightboxEntry.media_url && lightboxEntry.media_type === "video" ? (
              <video src={lightboxEntry.media_url} className="w-full rounded-2xl" controls autoPlay />
            ) : lightboxEntry.media_url ? (
              <img src={lightboxEntry.media_url} alt="" className="w-full rounded-2xl" />
            ) : null}
            <div className="glass rounded-2xl p-4 space-y-2">
              {lightboxEntry.title && (
                <h3 className="font-display font-semibold text-foreground">{lightboxEntry.title}</h3>
              )}
              <p className="text-sm text-foreground">{lightboxEntry.content}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(lightboxEntry.created_at), { addSuffix: true })}
                </span>
                <button
                  onClick={() => {
                    toggleFavorite.mutate({
                      id: lightboxEntry.id,
                      isFavorite: !lightboxEntry.is_favorite,
                    });
                    setLightboxEntry({ ...lightboxEntry, is_favorite: !lightboxEntry.is_favorite });
                  }}
                  className="p-2 rounded-full hover:bg-muted/50 transition-colors"
                >
                  <Star
                    className={`w-5 h-5 transition-colors ${
                      lightboxEntry.is_favorite ? "text-golden fill-golden" : "text-muted-foreground"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <JournalComposer
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        variant="journal"
        entryType="posts"
        initialTemplate="blank"
      />
    </div>
  );
};

export default GalleryView;
