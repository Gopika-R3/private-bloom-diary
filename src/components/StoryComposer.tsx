import { useRef, useState } from "react";
import { X, Camera, Image as ImageIcon, Send } from "lucide-react";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { useCreateStory } from "@/hooks/useStories";
import { burstConfetti } from "@/lib/confetti";
import { toast } from "sonner";

const StoryComposer = ({ onClose }: { onClose: () => void }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ url: string; type: string; file: File } | null>(null);
  const [caption, setCaption] = useState("");
  const { uploadMedia, uploading } = useMediaUpload();
  const create = useCreateStory();

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const type = f.type.startsWith("video") ? "video" : "image";
    setPreview({ url, type, file: f });
  };

  const post = async () => {
    if (!preview) return;
    try {
      const r = await uploadMedia(preview.file);
      if (!r) throw new Error("Upload failed");
      await create.mutateAsync({ media_url: r.url, media_type: r.type, caption: caption || undefined });
      burstConfetti();
      toast.success("Story posted! Vanishes in 24h ✨");
      onClose();
    } catch (e: any) {
      toast.error(e?.message || "Could not post");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col animate-fade-in-up">
      <div className="flex items-center justify-between p-4">
        <button onClick={onClose} className="p-2 rounded-full bg-white/10 text-white">
          <X className="w-5 h-5" />
        </button>
        <p className="text-white font-display font-semibold">New Story</p>
        <div className="w-9" />
      </div>

      <div className="flex-1 flex items-center justify-center px-5">
        {preview ? (
          preview.type === "video" ? (
            <video src={preview.url} className="max-h-[60vh] rounded-3xl shadow-2xl" controls autoPlay loop muted />
          ) : (
            <img src={preview.url} alt="" className="max-h-[60vh] rounded-3xl shadow-2xl" />
          )
        ) : (
          <div className="text-center space-y-4">
            <div className="w-32 h-32 mx-auto rounded-full bg-white/10 flex items-center justify-center">
              <Camera className="w-12 h-12 text-white/70" />
            </div>
            <p className="text-white/80 text-sm">Pick a photo or video</p>
            <button
              onClick={() => fileRef.current?.click()}
              className="px-6 py-3 rounded-full gradient-sunset text-primary-foreground font-medium shadow-glow hover:scale-105 active:scale-95 transition-all flex items-center gap-2 mx-auto"
            >
              <ImageIcon className="w-4 h-4" /> Choose from gallery
            </button>
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={onFile} />
      </div>

      {preview && (
        <div className="p-4 space-y-3">
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a caption…"
            maxLength={140}
            className="w-full bg-white/10 text-white placeholder:text-white/50 px-4 py-3 rounded-2xl border border-white/20 focus:outline-none focus:border-white/40"
          />
          <div className="flex gap-2">
            <button
              onClick={() => { setPreview(null); setCaption(""); }}
              className="px-4 py-3 rounded-2xl bg-white/10 text-white text-sm"
            >
              Replace
            </button>
            <button
              onClick={post}
              disabled={uploading || create.isPending}
              className="flex-1 py-3 rounded-2xl gradient-sunset text-primary-foreground font-medium shadow-glow disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" /> {uploading ? "Uploading…" : "Share to Circle"}
            </button>
          </div>
          <p className="text-[10px] text-white/50 text-center">Only your mutual circle can see this. Vanishes in 24 hours.</p>
        </div>
      )}
    </div>
  );
};

export default StoryComposer;