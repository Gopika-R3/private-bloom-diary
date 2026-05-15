import { useRef, useState } from "react";
import { Image, Film, Heart, Star, X, Play, Plus, Camera, Video, FolderOpen, Loader2, FileText } from "lucide-react";
import { useEntries, useMediaEntries, useFavoriteEntries, useOnThisDay, useToggleFavorite, useCreateEntry } from "@/hooks/useEntries";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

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
  const [uploadOpen, setUploadOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const [pendingMedia, setPendingMedia] = useState<{ url: string; type: string; name: string; mimeType: string } | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { uploadMedia, uploading, progress } = useMediaUpload();
  const createEntry = useCreateEntry();

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const result = await uploadMedia(file, { allowAny: true });
      if (result) setPendingMedia(result);
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    }
  };

  const resetUpload = () => {
    setUploadOpen(false);
    setCaption("");
    setPendingMedia(null);
  };

  const submitPost = async () => {
    if (!pendingMedia) {
      toast.error("Add a photo, video, or file first");
      return;
    }
    try {
      await createEntry.mutateAsync({
        entryType: "posts",
        content: caption || pendingMedia.name,
        mediaUrl: pendingMedia.url,
        mediaType: pendingMedia.type,
      });
      toast.success("Posted to your gallery ✨");
      resetUpload();
    } catch (err: any) {
      toast.error(err.message || "Couldn't post");
    }
  };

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
          onClick={() => setUploadOpen(true)}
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

      {/* Hidden file inputs */}
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
      <input ref={videoInputRef} type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
      <input ref={photoInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
      <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />

      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex items-end sm:items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-card border border-border/50 rounded-3xl p-5 shadow-soft space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-foreground">New post</h3>
                <p className="text-xs text-muted-foreground">Photo, video, or any file</p>
              </div>
              <button onClick={resetUpload} className="p-2 rounded-full hover:bg-muted">
                <X className="w-4 h-4 text-foreground" />
              </button>
            </div>

            {pendingMedia ? (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-muted">
                  {pendingMedia.type === "image" ? (
                    <img src={pendingMedia.url} alt="preview" className="w-full max-h-72 object-contain" />
                  ) : pendingMedia.type === "video" ? (
                    <video src={pendingMedia.url} controls className="w-full max-h-72" />
                  ) : (
                    <div className="p-6 flex items-center gap-3">
                      <FileText className="w-8 h-8 text-primary" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{pendingMedia.name}</p>
                        <p className="text-xs text-muted-foreground">{pendingMedia.mimeType || "file"}</p>
                      </div>
                    </div>
                  )}
                  <button
                    onClick={() => setPendingMedia(null)}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/60 text-background hover:bg-foreground/80"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a caption (optional)…"
                  rows={3}
                  className="w-full bg-muted/50 border border-border/50 rounded-2xl p-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <button
                  onClick={submitPost}
                  disabled={createEntry.isPending}
                  className="w-full gradient-sunset text-primary-foreground rounded-2xl py-3 font-medium shadow-soft disabled:opacity-50"
                >
                  {createEntry.isPending ? "Posting…" : "Post"}
                </button>
              </div>
            ) : uploading ? (
              <div className="flex flex-col items-center gap-3 py-10">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-sm text-muted-foreground">Uploading… {progress}%</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  className="bg-blush p-5 rounded-2xl text-left hover:scale-[1.02] hover:shadow-soft transition-all space-y-2"
                >
                  <Camera className="w-6 h-6 text-foreground" />
                  <p className="text-sm font-medium text-foreground">Take photo</p>
                  <p className="text-[11px] text-muted-foreground">Open camera</p>
                </button>
                <button
                  onClick={() => videoInputRef.current?.click()}
                  className="bg-lavender p-5 rounded-2xl text-left hover:scale-[1.02] hover:shadow-soft transition-all space-y-2"
                >
                  <Video className="w-6 h-6 text-foreground" />
                  <p className="text-sm font-medium text-foreground">Record video</p>
                  <p className="text-[11px] text-muted-foreground">Open camera</p>
                </button>
                <button
                  onClick={() => photoInputRef.current?.click()}
                  className="bg-sky p-5 rounded-2xl text-left hover:scale-[1.02] hover:shadow-soft transition-all space-y-2"
                >
                  <Image className="w-6 h-6 text-foreground" />
                  <p className="text-sm font-medium text-foreground">From gallery</p>
                  <p className="text-[11px] text-muted-foreground">Photos & videos</p>
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-warm-glow p-5 rounded-2xl text-left hover:scale-[1.02] hover:shadow-soft transition-all space-y-2"
                >
                  <FolderOpen className="w-6 h-6 text-foreground" />
                  <p className="text-sm font-medium text-foreground">Any file</p>
                  <p className="text-[11px] text-muted-foreground">PDF, doc, audio…</p>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default GalleryView;
