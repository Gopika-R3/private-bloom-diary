import { useState, useRef } from "react";
import { X, Send, ImagePlus, Loader2, Archive, Wind } from "lucide-react";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { useCreateStory } from "@/hooks/useStories";
import { toast } from "sonner";

interface StoryCreatorProps {
  isOpen: boolean;
  onClose: () => void;
}

const StoryCreator = ({ isOpen, onClose }: StoryCreatorProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [save, setSave] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { uploadMedia, uploading, progress } = useMediaUpload();
  const createStory = useCreateStory();

  if (!isOpen) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) {
      toast.error("File too large (max 50MB)");
      return;
    }
    const ext = f.name.split(".").pop()?.toLowerCase() || "";
    const isVideo = ["mp4", "mov", "webm", "avi"].includes(ext);
    setFile(f);
    setType(isVideo ? "video" : "image");
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setType(null);
    setCaption("");
    setSave(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handlePost = async () => {
    if (!file) return;
    try {
      const result = await uploadMedia(file);
      if (!result) throw new Error("Upload failed");
      await createStory.mutateAsync({
        mediaUrl: result.url,
        mediaType: result.type,
        caption: caption || undefined,
        saveToArchive: save,
      });
      toast.success(save ? "Story posted — saved to archive 💫" : "Story posted — fades in 24h 🌙");
      reset();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Could not post");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg mx-4 mb-4 sm:mb-0 glass border border-border/50 rounded-3xl shadow-glow animate-fade-in-up overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 flex items-center justify-between gradient-sunset shrink-0">
          <h2 className="font-display text-lg font-semibold text-primary-foreground">New Story · 24h</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-background/10">
            <X className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {!preview ? (
            <button
              onClick={() => inputRef.current?.click()}
              className="w-full aspect-[3/4] rounded-2xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary hover:text-foreground transition-all"
            >
              <ImagePlus className="w-10 h-10" />
              <p className="text-sm font-medium">Tap to add photo or video</p>
              <p className="text-xs">Visible to your circle for 24h</p>
            </button>
          ) : (
            <div className="relative rounded-2xl overflow-hidden bg-foreground/5">
              {type === "video" ? (
                <video src={preview} className="w-full max-h-[50vh] object-contain" controls />
              ) : (
                <img src={preview} alt="" className="w-full max-h-[50vh] object-contain" />
              )}
              <button
                onClick={reset}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/60 text-background"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <input ref={inputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFile} />

          {preview && (
            <>
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption (optional)"
                className="w-full bg-background/40 border border-border/30 rounded-xl px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              />

              {/* Save toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSave(false)}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all
                    ${!save
                      ? "gradient-sunset text-primary-foreground shadow-soft"
                      : "glass border border-border/50 text-muted-foreground"}`}
                >
                  <Wind className="w-4 h-4" />
                  Let it fade
                </button>
                <button
                  onClick={() => setSave(true)}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all
                    ${save
                      ? "gradient-sunset text-primary-foreground shadow-soft"
                      : "glass border border-border/50 text-muted-foreground"}`}
                >
                  <Archive className="w-4 h-4" />
                  Save to archive
                </button>
              </div>

              {uploading && (
                <div className="space-y-1">
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full gradient-sunset transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground text-center">Uploading…</p>
                </div>
              )}

              <button
                onClick={handlePost}
                disabled={uploading || createStory.isPending}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl gradient-sunset text-primary-foreground font-medium shadow-soft hover:shadow-glow transition-all disabled:opacity-50"
              >
                {uploading || createStory.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Post Story
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default StoryCreator;
