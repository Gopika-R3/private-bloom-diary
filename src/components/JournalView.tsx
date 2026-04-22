import { useState } from "react";
import { BookOpen, Trash2, Star, Lock, Plus } from "lucide-react";
import { useEntries, useDeleteEntry, useToggleFavorite } from "@/hooks/useEntries";
import { formatDistanceToNow, format } from "date-fns";
import { decodeJournalTags, getTheme, getTemplate } from "@/lib/journalThemes";
import JournalComposer from "./JournalComposer";

const JournalView = () => {
  const [filter, setFilter] = useState<"all" | "journal" | "posts" | "capsules" | "favorites">("all");
  const [composerOpen, setComposerOpen] = useState<null | "journal" | "memory_capsule">(null);

  const { data: entries, isLoading } = useEntries();
  const deleteEntry = useDeleteEntry();
  const toggleFavorite = useToggleFavorite();

  const now = Date.now();

  const visible = (entries || []).filter((e) => {
    const isCapsule = e.entry_type === "dreams" || (e.tags || []).includes("capsule");
    const isPost = e.entry_type === "posts";
    const isJournal = !isPost && !isCapsule;

    if (filter === "favorites") return e.is_favorite;
    if (filter === "journal") return isJournal;
    if (filter === "posts") return isPost;
    if (filter === "capsules") return isCapsule;
    return true;
  });

  const filters = [
    { key: "all", label: "All" },
    { key: "journal", label: "📔 Journal" },
    { key: "posts", label: "📸 Posts" },
    { key: "capsules", label: "🔒 Capsules" },
    { key: "favorites", label: "⭐ Favorites" },
  ] as const;

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Journal</h2>
          <p className="text-muted-foreground text-sm">Your beautiful timeline</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setComposerOpen("memory_capsule")}
            className="px-3 py-2 rounded-full glass border border-border/50 text-xs font-medium text-foreground flex items-center gap-1 hover:shadow-soft"
            title="Memory capsule"
          >
            <Lock className="w-3.5 h-3.5" /> Capsule
          </button>
          <button
            onClick={() => setComposerOpen("journal")}
            className="px-3 py-2 rounded-full gradient-sunset text-primary-foreground text-xs font-medium flex items-center gap-1 shadow-soft"
          >
            <Plus className="w-3.5 h-3.5" /> Write
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              filter === f.key
                ? "gradient-sunset text-primary-foreground shadow-soft"
                : "glass border border-border/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass border border-border/50 rounded-2xl p-5 animate-pulse h-28" />
          ))}
        </div>
      ) : visible.length > 0 ? (
        <div className="space-y-3">
          {visible.map((entry, i) => {
            const decoded = decodeJournalTags(entry.tags);
            const theme = getTheme(decoded.themeId);
            const template = getTemplate(decoded.templateId);
            const isCapsule = entry.entry_type === "dreams" || decoded.extra.includes("capsule");
            const locked = isCapsule && entry.unlock_at && new Date(entry.unlock_at).getTime() > now;

            return (
              <div
                key={entry.id}
                className="rounded-2xl overflow-hidden shadow-soft hover:shadow-glow transition-all duration-300 group animate-fade-in-up border border-border/50"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                {entry.media_url && !locked && (
                  <div className="relative">
                    {entry.media_type === "video" ? (
                      <video src={entry.media_url} className="w-full h-40 object-cover" />
                    ) : (
                      <img src={entry.media_url} alt="" className="w-full h-40 object-cover" />
                    )}
                  </div>
                )}

                <div className={`${theme.paperClass} p-5`}>
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className={`flex items-center gap-1.5 text-[10px] ${theme.textClass} opacity-70 mb-1.5`}>
                        <span>{theme.emoji}</span>
                        <span>·</span>
                        <span>{template.emoji} {template.name}</span>
                        {isCapsule && (
                          <>
                            <span>·</span>
                            <Lock className="w-3 h-3" />
                            {entry.unlock_at && <span>{format(new Date(entry.unlock_at), "MMM d, yyyy")}</span>}
                          </>
                        )}
                      </div>
                      {entry.title && (
                        <h3 className={`${theme.fontClass} font-bold ${theme.textClass} text-lg mb-1 leading-tight`}>
                          {entry.title}
                        </h3>
                      )}
                      {locked ? (
                        <p className={`text-sm italic ${theme.textClass} opacity-70`}>
                          🔒 Sealed — opens {format(new Date(entry.unlock_at!), "MMMM d, yyyy")}
                        </p>
                      ) : (
                        <p className={`text-sm ${theme.fontClass} ${theme.textClass} leading-relaxed whitespace-pre-wrap line-clamp-6`}>
                          {entry.content}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <span className={`text-[10px] ${theme.textClass} opacity-60`}>
                          {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                        </span>
                        {entry.is_shared && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-background/60 text-foreground">shared</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        onClick={() => toggleFavorite.mutate({ id: entry.id, isFavorite: !entry.is_favorite })}
                        className="p-1.5 rounded-lg hover:bg-background/40"
                      >
                        <Star className={`w-3.5 h-3.5 ${entry.is_favorite ? "text-amber-500 fill-amber-500" : `${theme.textClass} opacity-50`}`} />
                      </button>
                      <button
                        onClick={() => deleteEntry.mutate(entry.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-destructive/10"
                      >
                        <Trash2 className={`w-3.5 h-3.5 ${theme.textClass} opacity-60`} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <BookOpen className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground font-display text-lg">Your journal is waiting</p>
          <p className="text-sm text-muted-foreground mt-1">Tap "Write" to start ✨</p>
        </div>
      )}

      <JournalComposer
        isOpen={composerOpen !== null}
        onClose={() => setComposerOpen(null)}
        variant={composerOpen === "memory_capsule" ? "memory_capsule" : "journal"}
      />
    </div>
  );
};

export default JournalView;
