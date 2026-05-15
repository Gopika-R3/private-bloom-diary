import { useState } from "react";
import { BookOpen, Trash2, Star, Mail, Plus, FolderOpen, ChevronLeft } from "lucide-react";
import { useEntries, useDeleteEntry, useToggleFavorite } from "@/hooks/useEntries";
import { useFolders, useDeleteFolder } from "@/hooks/useFolders";
import { formatDistanceToNow } from "date-fns";
import { decodeJournalTags, getTheme, getTemplate } from "@/lib/journalThemes";
import { getWallpaper } from "@/lib/wallpapers";
import BlockRenderer from "./journal/BlockRenderer";
import type { Block } from "@/lib/blocks";
import JournalComposer from "./JournalComposer";
import { toast } from "sonner";
import { SignedImg, SignedVideo } from "./SignedMedia";

const JournalView = () => {
  const [filter, setFilter] = useState<"all" | "favorites" | "letters">("all");
  const [composerOpen, setComposerOpen] = useState<null | "journal" | "letter">(null);
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);

  const { data: entries, isLoading } = useEntries();
  const { data: folders } = useFolders();
  const deleteEntry = useDeleteEntry();
  const toggleFavorite = useToggleFavorite();
  const deleteFolder = useDeleteFolder();

  // Count entries per folder
  const folderCounts: Record<string, number> = {};
  (entries || []).forEach((e) => {
    if (e.folder_id) folderCounts[e.folder_id] = (folderCounts[e.folder_id] || 0) + 1;
  });

  const openFolder = openFolderId ? folders?.find((f) => f.id === openFolderId) : null;
  const folderEntries = openFolderId
    ? (entries || []).filter((e) => e.folder_id === openFolderId)
    : [];

  const visible = openFolderId
    ? folderEntries
    : (entries || []).filter((e) => {
        if (filter === "favorites") return e.is_favorite;
        if (filter === "letters") return (e.tags || []).includes("letter");
        return true;
      });

  const filters = [
    { key: "all", label: "All" },
    { key: "letters", label: "💌 Letters" },
    { key: "favorites", label: "⭐ Favorites" },
  ] as const;

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">
            {openFolder ? `${openFolder.emoji || "📁"} ${openFolder.name}` : "Journal"}
          </h2>
          <p className="text-muted-foreground text-sm">
            {openFolder ? `${folderEntries.length} ${folderEntries.length === 1 ? "entry" : "entries"}` : "Your beautiful timeline"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setComposerOpen("letter")}
            className="px-3 py-2 rounded-full glass border border-border/50 text-xs font-medium text-foreground flex items-center gap-1 hover:shadow-soft"
            title="Write a letter"
          >
            <Mail className="w-3.5 h-3.5" /> Letter
          </button>
          <button
            onClick={() => setComposerOpen("journal")}
            className="px-3 py-2 rounded-full gradient-sunset text-primary-foreground text-xs font-medium flex items-center gap-1 shadow-soft"
          >
            <Plus className="w-3.5 h-3.5" /> Write
          </button>
        </div>
      </div>

      {openFolder ? (
        <button
          onClick={() => setOpenFolderId(null)}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> All folders
        </button>
      ) : (
        <>
          {/* Folders strip */}
          {folders && folders.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Folders</p>
              <div className="grid grid-cols-2 gap-2">
                {folders.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setOpenFolderId(f.id)}
                    className="group relative glass border border-border/50 rounded-2xl p-3 flex items-center gap-2 hover:shadow-soft hover:border-primary/30 transition-all text-left"
                  >
                    <span className="text-2xl">{f.emoji || "📁"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-semibold text-foreground text-sm truncate">{f.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {folderCounts[f.id] || 0} entries
                      </p>
                    </div>
                    {!f.is_auto && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete folder "${f.name}"? Entries will not be deleted.`)) {
                            deleteFolder.mutate(f.id);
                            toast.success("Folder removed");
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3 h-3 text-muted-foreground" />
                      </button>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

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
        </>
      )}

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
            const wallpaper = getWallpaper(decoded.themeId);
            const theme = getTheme(decoded.themeId);
            const template = getTemplate(decoded.templateId);
            const isLetter = decoded.extra.includes("letter");
            const blocks = (entry as any).blocks as Block[] | null;

            return (
              <div
                key={entry.id}
                className="rounded-2xl overflow-hidden shadow-soft hover:shadow-glow transition-all duration-300 group animate-fade-in-up border border-border/50"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                {entry.media_url && (
                  <div className="relative">
                    {entry.media_type === "video" ? (
                      <SignedVideo src={entry.media_url} className="w-full h-40 object-cover" />
                    ) : (
                      <SignedImg src={entry.media_url} alt="" className="w-full h-40 object-cover" />
                    )}
                  </div>
                )}

                <div
                  className={`relative ${wallpaper.surfaceClass} p-5`}
                  style={wallpaper.surfaceStyle}
                >
                  {wallpaper.overlayClass && (
                    <span className={`wp-overlay ${wallpaper.overlayClass}`} />
                  )}
                  <div className="relative z-10">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className={`flex items-center gap-1.5 text-[10px] ${wallpaper.textClass} opacity-70 mb-1.5`}>
                        <span>{wallpaper.emoji}</span>
                        <span>·</span>
                        <span>{template.emoji} {template.name}</span>
                        {isLetter && (
                          <>
                            <span>·</span>
                            <Mail className="w-3 h-3" />
                            <span>Letter</span>
                          </>
                        )}
                      </div>
                      {entry.title && (
                        <h3 className={`${wallpaper.fontClass} font-bold ${wallpaper.textClass} text-lg mb-1 leading-tight`}>
                          {entry.title}
                        </h3>
                      )}
                      {blocks && blocks.length > 0 ? (
                        <BlockRenderer
                          blocks={blocks}
                          textClass={wallpaper.textClass}
                          fontClass={wallpaper.fontClass}
                          compact
                        />
                      ) : (
                        <p className={`text-sm ${wallpaper.fontClass} ${wallpaper.textClass} leading-relaxed whitespace-pre-wrap line-clamp-6`}>
                          {entry.content}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <span className={`text-[10px] ${wallpaper.textClass} opacity-60`}>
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
                        <Star className={`w-3.5 h-3.5 ${entry.is_favorite ? "text-amber-500 fill-amber-500" : `${wallpaper.textClass} opacity-50`}`} />
                      </button>
                      <button
                        onClick={() => deleteEntry.mutate(entry.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-destructive/10"
                      >
                        <Trash2 className={`w-3.5 h-3.5 ${wallpaper.textClass} opacity-60`} />
                      </button>
                    </div>
                  </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 glass border border-border/50 rounded-2xl">
          {openFolder ? (
            <FolderOpen className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          ) : (
            <BookOpen className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          )}
          <p className="text-muted-foreground font-display text-lg">
            {openFolder ? "This folder is empty" : "Your journal is waiting"}
          </p>
          <p className="text-sm text-muted-foreground mt-1">Tap "Write" to start ✨</p>
        </div>
      )}

      <JournalComposer
        isOpen={composerOpen !== null}
        onClose={() => setComposerOpen(null)}
        variant={composerOpen === "letter" ? "letter" : "journal"}
      />
    </div>
  );
};

export default JournalView;
