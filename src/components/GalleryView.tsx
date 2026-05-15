import { useMemo, useRef, useState } from "react";
import {
  Image, Film, Heart, Star, X, Play, Plus, Camera, Video, FolderOpen,
  Loader2, FileText, Edit3, Trash2, ChevronLeft, ChevronRight, Save, Download,
} from "lucide-react";
import {
  useEntries, useMediaEntries, useFavoriteEntries, useOnThisDay, useToggleFavorite,
  useCreateEntry, useUpdateEntry, useDeleteEntry, type MediaItem,
} from "@/hooks/useEntries";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { SignedImg, SignedVideo } from "./SignedMedia";
import { getSignedMediaUrl } from "@/hooks/useSignedMedia";

const typeEmoji: Record<string, string> = {
  stories: "📖", thoughts: "💭", mood: "🌈", quotes: "✨",
  dreams: "🌙", highlights: "☀️", lows: "🌧️", posts: "🦋",
};

const MAX_FILES_PER_POST = 10;

const getMediaList = (entry: any): MediaItem[] => {
  if (Array.isArray(entry?.media_items) && entry.media_items.length > 0) {
    return entry.media_items as MediaItem[];
  }
  if (entry?.media_url) {
    return [{ url: entry.media_url, type: entry.media_type || "image" }];
  }
  return [];
};

const GalleryView = () => {
  const { data: posts } = useEntries("posts");
  const { data: mediaEntries, isLoading } = useMediaEntries();
  const { data: favorites } = useFavoriteEntries();
  const { data: onThisDay } = useOnThisDay();
  const toggleFavorite = useToggleFavorite();
  const updateEntry = useUpdateEntry();
  const deleteEntry = useDeleteEntry();
  const [activeFilter, setActiveFilter] = useState<"all" | "photos" | "videos" | "favorites">("all");
  const [lightboxEntry, setLightboxEntry] = useState<any>(null);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const [pendingMedia, setPendingMedia] = useState<MediaItem[]>([]);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { uploadMedia, uploading, progress } = useMediaUpload();
  const createEntry = useCreateEntry();

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const remaining = MAX_FILES_PER_POST - pendingMedia.length;
    if (remaining <= 0) {
      toast.error(`Up to ${MAX_FILES_PER_POST} files per post`);
      return;
    }
    const accepted = files.slice(0, remaining);
    if (files.length > remaining) {
      toast.message(`Only added the first ${remaining} — limit is ${MAX_FILES_PER_POST} per post`);
    }
    for (const file of accepted) {
      try {
        const result = await uploadMedia(file, { allowAny: true });
        if (result) {
          setPendingMedia((prev) => [
            ...prev,
            { url: result.url, type: result.type, name: result.name, mimeType: result.mimeType },
          ]);
        }
      } catch (err: any) {
        toast.error(`${file.name}: ${err.message || "upload failed"}`);
      }
    }
  };

  const resetUpload = () => {
    setUploadOpen(false);
    setCaption("");
    setPendingMedia([]);
  };

  const submitPost = async () => {
    if (pendingMedia.length === 0 && !caption.trim()) {
      toast.error("Add a file or write a caption");
      return;
    }
    try {
      await createEntry.mutateAsync({
        entryType: "posts",
        content: caption || pendingMedia[0]?.name || "",
        mediaItems: pendingMedia,
      });
      toast.success("Posted to your gallery ✨");
      resetUpload();
    } catch (err: any) {
      toast.error(err.message || "Couldn't post");
    }
  };

  const postMedia = (mediaEntries || []).filter((e) => e.entry_type === "posts");
  const postFavorites = (favorites || []).filter((e) => e.entry_type === "posts");

  const filteredEntries = useMemo(() => {
    if (activeFilter === "favorites") return postFavorites;
    if (activeFilter === "photos")
      return postMedia.filter((e) => getMediaList(e).some((m) => m.type === "image"));
    if (activeFilter === "videos")
      return postMedia.filter((e) => getMediaList(e).some((m) => m.type === "video"));
    return posts || [];
  }, [activeFilter, postFavorites, postMedia, posts]);

  const openLightbox = (entry: any) => {
    setLightboxEntry(entry);
    setCarouselIdx(0);
    setEditing(false);
    setEditCaption(entry.content || "");
  };

  const closeLightbox = () => {
    setLightboxEntry(null);
    setEditing(false);
  };

  const lightboxMedia = lightboxEntry ? getMediaList(lightboxEntry) : [];
  const currentMedia = lightboxMedia[carouselIdx];

  const saveEdit = async () => {
    if (!lightboxEntry) return;
    try {
      await updateEntry.mutateAsync({ id: lightboxEntry.id, content: editCaption });
      toast.success("Updated");
      setLightboxEntry({ ...lightboxEntry, content: editCaption });
      setEditing(false);
    } catch (err: any) {
      toast.error(err.message || "Couldn't save");
    }
  };

  const handleDelete = async () => {
    if (!lightboxEntry) return;
    if (!window.confirm("Delete this post permanently?")) return;
    try {
      await deleteEntry.mutateAsync(lightboxEntry.id);
      toast.success("Deleted");
      closeLightbox();
    } catch (err: any) {
      toast.error(err.message || "Couldn't delete");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-foreground">Posts</h2>
          <p className="text-muted-foreground text-sm">Photos, videos, files — anything</p>
        </div>
        <button
          onClick={() => setUploadOpen(true)}
          className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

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
                <SignedImg src={entry.media_url} alt="" className="w-12 h-12 rounded-lg object-cover" />
              )}
            </div>
          ))}
        </div>
      )}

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

      {isLoading ? (
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-square rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filteredEntries.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {filteredEntries.map((entry) => {
            const items = getMediaList(entry);
            const first = items[0];
            return (
              <button
                key={entry.id}
                onClick={() => openLightbox(entry)}
                className="relative aspect-square rounded-xl overflow-hidden group bg-muted/40 text-left"
              >
                {first?.type === "video" ? (
                  <>
                    <SignedVideo src={first.url} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center bg-foreground/20">
                      <Play className="w-8 h-8 text-background fill-background/80" />
                    </div>
                  </>
                ) : first?.type === "image" ? (
                  <SignedImg src={first.url} alt="" className="w-full h-full object-cover" />
                ) : first ? (
                  <div className="h-full flex flex-col items-center justify-center gap-1 p-2 text-center">
                    <FileText className="w-7 h-7 text-primary/70" />
                    <p className="text-[10px] text-muted-foreground line-clamp-2 break-all">{first.name || "File"}</p>
                  </div>
                ) : (
                  <div className="h-full flex flex-col justify-between p-2">
                    <p className="font-display text-sm font-semibold text-foreground line-clamp-2">{entry.title || "Post"}</p>
                    <p className="text-xs text-muted-foreground line-clamp-5 whitespace-pre-wrap">{entry.content}</p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                {items.length > 1 && (
                  <span className="absolute top-2 left-2 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-foreground/60 text-background">
                    1/{items.length}
                  </span>
                )}
                {entry.is_favorite && (
                  <Heart className="absolute top-2 right-2 w-4 h-4 text-primary fill-primary" />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16">
          <Image className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground font-display text-lg">No memories yet</p>
          <p className="text-sm text-muted-foreground mt-1">Tap + to share a photo, video, or file</p>
        </div>
      )}

      {/* Lightbox */}
      {lightboxEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/80 backdrop-blur-md p-4">
          <button
            onClick={closeLightbox}
            className="absolute top-4 right-4 p-2 rounded-full bg-background/20 text-background hover:bg-background/40 transition-colors z-10"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="max-w-lg w-full space-y-3 max-h-[92vh] overflow-y-auto">
            {currentMedia ? (
              <div className="relative">
                {currentMedia.type === "video" ? (
                  <SignedVideo src={currentMedia.url} className="w-full rounded-2xl max-h-[60vh]" controls autoPlay />
                ) : currentMedia.type === "image" ? (
                  <SignedImg src={currentMedia.url} alt="" className="w-full rounded-2xl max-h-[60vh] object-contain bg-foreground/40" />
                ) : (
                  <button
                    onClick={async () => {
                      const u = await getSignedMediaUrl(currentMedia.url);
                      if (u) window.open(u, "_blank", "noopener,noreferrer");
                      else toast.error("Could not open file");
                    }}
                    className="w-full flex items-center gap-3 p-5 rounded-2xl bg-background/90 hover:bg-background text-left"
                  >
                    <FileText className="w-8 h-8 text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{currentMedia.name || "File"}</p>
                      <p className="text-xs text-muted-foreground">{currentMedia.mimeType || "Tap to open"}</p>
                    </div>
                    <Download className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
                {lightboxMedia.length > 1 && (
                  <>
                    <button
                      onClick={() => setCarouselIdx((i) => (i - 1 + lightboxMedia.length) % lightboxMedia.length)}
                      className="absolute top-1/2 left-2 -translate-y-1/2 p-2 rounded-full bg-background/60 text-foreground hover:bg-background"
                      aria-label="Previous"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setCarouselIdx((i) => (i + 1) % lightboxMedia.length)}
                      className="absolute top-1/2 right-2 -translate-y-1/2 p-2 rounded-full bg-background/60 text-foreground hover:bg-background"
                      aria-label="Next"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {lightboxMedia.map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 rounded-full transition-all ${
                            i === carouselIdx ? "bg-background w-4" : "bg-background/50 w-1.5"
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : null}
            <div className="glass rounded-2xl p-4 space-y-3">
              {lightboxEntry.title && (
                <h3 className="font-display font-semibold text-foreground">{lightboxEntry.title}</h3>
              )}
              {editing ? (
                <textarea
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  className="w-full bg-muted/50 border border-border/50 rounded-xl p-2.5 text-sm text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              ) : (
                <p className="text-sm text-foreground whitespace-pre-wrap">{lightboxEntry.content}</p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(lightboxEntry.created_at), { addSuffix: true })}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      toggleFavorite.mutate({
                        id: lightboxEntry.id,
                        isFavorite: !lightboxEntry.is_favorite,
                      });
                      setLightboxEntry({ ...lightboxEntry, is_favorite: !lightboxEntry.is_favorite });
                    }}
                    className="p-2 rounded-full hover:bg-muted/50 transition-colors"
                    title="Favorite"
                  >
                    <Star
                      className={`w-4 h-4 transition-colors ${
                        lightboxEntry.is_favorite ? "text-golden fill-golden" : "text-muted-foreground"
                      }`}
                    />
                  </button>
                  {editing ? (
                    <button
                      onClick={saveEdit}
                      disabled={updateEntry.isPending}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full gradient-sunset text-primary-foreground text-xs font-medium shadow-soft disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {updateEntry.isPending ? "Saving…" : "Save"}
                    </button>
                  ) : (
                    <button
                      onClick={() => { setEditing(true); setEditCaption(lightboxEntry.content || ""); }}
                      className="p-2 rounded-full hover:bg-muted/50"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4 text-muted-foreground" />
                    </button>
                  )}
                  <button
                    onClick={handleDelete}
                    disabled={deleteEntry.isPending}
                    className="p-2 rounded-full hover:bg-destructive/15 disabled:opacity-50"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden file inputs */}
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden"
        onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
      <input ref={videoInputRef} type="file" accept="video/*" capture="environment" className="hidden"
        onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
      <input ref={photoInputRef} type="file" accept="image/*,video/*" multiple className="hidden"
        onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
      <input ref={fileInputRef} type="file" multiple className="hidden"
        onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />

      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex items-end sm:items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-card border border-border/50 rounded-3xl p-5 shadow-soft space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-foreground">New post</h3>
                <p className="text-xs text-muted-foreground">Up to {MAX_FILES_PER_POST} photos, videos, or files</p>
              </div>
              <button onClick={resetUpload} className="p-2 rounded-full hover:bg-muted">
                <X className="w-4 h-4 text-foreground" />
              </button>
            </div>

            {pendingMedia.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {pendingMedia.map((m, i) => (
                  <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-muted">
                    {m.type === "image" ? (
                      <SignedImg src={m.url} alt="" className="w-full h-full object-cover" />
                    ) : m.type === "video" ? (
                      <>
                        <SignedVideo src={m.url} className="w-full h-full object-cover" />
                        <Play className="absolute inset-0 m-auto w-6 h-6 text-background drop-shadow" />
                      </>
                    ) : (
                      <div className="h-full p-2 flex flex-col items-center justify-center text-center">
                        <FileText className="w-5 h-5 text-primary mb-1" />
                        <p className="text-[9px] text-muted-foreground line-clamp-2 break-all">{m.name}</p>
                      </div>
                    )}
                    <button
                      onClick={() => setPendingMedia((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 p-1 rounded-full bg-foreground/70 text-background hover:bg-foreground"
                      aria-label="Remove"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {uploading && (
              <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-muted/60">
                <Loader2 className="w-4 h-4 text-primary animate-spin" />
                <p className="text-xs text-muted-foreground flex-1">Uploading… {progress}%</p>
              </div>
            )}

            {pendingMedia.length < MAX_FILES_PER_POST && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  className="bg-blush p-4 rounded-2xl text-left hover:scale-[1.02] hover:shadow-soft transition-all space-y-1.5"
                >
                  <Camera className="w-5 h-5 text-foreground" />
                  <p className="text-sm font-medium text-foreground">Take photo</p>
                </button>
                <button
                  onClick={() => videoInputRef.current?.click()}
                  className="bg-lavender p-4 rounded-2xl text-left hover:scale-[1.02] hover:shadow-soft transition-all space-y-1.5"
                >
                  <Video className="w-5 h-5 text-foreground" />
                  <p className="text-sm font-medium text-foreground">Record video</p>
                </button>
                <button
                  onClick={() => photoInputRef.current?.click()}
                  className="bg-sky p-4 rounded-2xl text-left hover:scale-[1.02] hover:shadow-soft transition-all space-y-1.5"
                >
                  <Image className="w-5 h-5 text-foreground" />
                  <p className="text-sm font-medium text-foreground">Gallery</p>
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-warm-glow p-4 rounded-2xl text-left hover:scale-[1.02] hover:shadow-soft transition-all space-y-1.5"
                >
                  <FolderOpen className="w-5 h-5 text-foreground" />
                  <p className="text-sm font-medium text-foreground">Any file</p>
                </button>
              </div>
            )}

            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a caption (optional)…"
              rows={3}
              maxLength={2000}
              className="w-full bg-muted/50 border border-border/50 rounded-2xl p-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              onClick={submitPost}
              disabled={createEntry.isPending || uploading || (pendingMedia.length === 0 && !caption.trim())}
              className="w-full gradient-sunset text-primary-foreground rounded-2xl py-3 font-medium shadow-soft disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createEntry.isPending ? "Posting…" : pendingMedia.length > 0 ? `Post ${pendingMedia.length} item${pendingMedia.length > 1 ? "s" : ""}` : "Post"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GalleryView;
