import { useState, useRef } from "react";
import { X, Send, Share2, ImagePlus, Video, Loader2, Lock } from "lucide-react";
import MoodSelector from "./MoodSelector";
import MemoryCapsule from "./MemoryCapsule";
import AiCompanionBubble from "./AiCompanionBubble";
import { useCreateEntry } from "@/hooks/useEntries";
import { useAiCompanion } from "@/hooks/useAiCompanion";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];

interface QuickEntryProps {
  isOpen: boolean;
  onClose: () => void;
  entryType: string;
  initialPrompt?: string;
}

const entryConfig: Record<string, { placeholder: string; icon: string; color: string }> = {
  stories: { placeholder: "Tell your story...", icon: "📖", color: "bg-blush" },
  thoughts: { placeholder: "What's on your mind...", icon: "💭", color: "bg-lavender" },
  mood: { placeholder: "How was your day...", icon: "🌈", color: "bg-warm-glow" },
  quotes: { placeholder: "A quote that touched your soul...", icon: "✨", color: "bg-sage" },
  dreams: { placeholder: "What did you dream about...", icon: "🌙", color: "bg-sky" },
  highlights: { placeholder: "The best part of today was...", icon: "☀️", color: "bg-warm-glow" },
  lows: { placeholder: "The hardest part was...", icon: "🌧️", color: "bg-muted" },
  posts: { placeholder: "Share something beautiful...", icon: "🦋", color: "bg-blush" },
};

const QuickEntry = ({ isOpen, onClose, entryType, initialPrompt }: QuickEntryProps) => {
  const [text, setText] = useState(initialPrompt || "");
  const [title, setTitle] = useState("");
  const [mood, setMood] = useState<string | null>(null);
  const [isShared, setIsShared] = useState(false);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaType, setMediaType] = useState<string | null>(null);
  const [unlockAt, setUnlockAt] = useState<Date | null>(null);
  const [showCapsule, setShowCapsule] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createEntry = useCreateEntry();
  const { uploadMedia, uploading, progress } = useMediaUpload();
  const aiCompanion = useAiCompanion();
  const config = entryConfig[entryType] || entryConfig.thoughts;

  if (!isOpen) return null;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { toast.error("File too large (max 50MB)"); return; }
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const isVideo = ["mp4", "mov", "webm", "avi"].includes(ext);
    setMediaFile(file);
    setMediaType(isVideo ? "video" : "image");
    const reader = new FileReader();
    reader.onload = () => setMediaPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const removeMedia = () => {
    setMediaFile(null); setMediaPreview(null); setMediaType(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    if (!text.trim() && !mediaFile) return;
    try {
      let mediaUrl: string | undefined;
      let uploadedType: string | undefined;
      if (mediaFile) {
        const result = await uploadMedia(mediaFile);
        if (result) { mediaUrl = result.url; uploadedType = result.type; }
      }

      const entry = await createEntry.mutateAsync({
        entryType: entryType as EntryType,
        content: text || (mediaType === "image" ? "📷" : "🎬"),
        mood: mood || undefined,
        isShared,
        title: title || undefined,
        mediaUrl,
        mediaType: uploadedType,
      });

      // Update unlock_at if capsule is set
      if (unlockAt && entry) {
        await supabase.from("journal_entries")
          .update({ unlock_at: unlockAt.toISOString() })
          .eq("id", entry.id);
      }

      // Get AI companion response
      const aiResponse = await aiCompanion.getResponse(text, entryType, mood || undefined);
      
      // Store AI response
      if (aiResponse && entry) {
        await supabase.from("journal_entries")
          .update({ ai_response: aiResponse })
          .eq("id", entry.id);
      }

      setSaved(true);
      toast.success(unlockAt ? "Memory capsule sealed! 🔒" : "Saved ✨");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    }
  };

  const handleClose = () => {
    setText(""); setTitle(""); setMood(null); setIsShared(false);
    removeMedia(); setUnlockAt(null); setShowCapsule(false);
    setSaved(false); aiCompanion.reset(); onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative w-full max-w-lg mx-4 mb-4 sm:mb-0 glass border border-border/50 rounded-3xl shadow-glow animate-fade-in-up overflow-hidden max-h-[85vh] flex flex-col">
        <div className={`${config.color} px-6 py-4 flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{config.icon}</span>
            <h2 className="font-display text-lg font-semibold text-foreground capitalize">{entryType}</h2>
          </div>
          <button onClick={handleClose} className="p-2 rounded-full hover:bg-foreground/10 transition-colors">
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {saved ? (
            <AiCompanionBubble response={aiCompanion.response} loading={aiCompanion.loading} />
          ) : (
            <>
              {entryType === "mood" && <MoodSelector selectedMood={mood} onSelect={setMood} />}

              {(entryType === "stories" || entryType === "posts") && (
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title (optional)"
                  className="w-full bg-transparent text-foreground placeholder:text-muted-foreground 
                    outline-none font-display text-lg font-semibold border-b border-border/30 pb-2"
                />
              )}

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={initialPrompt ? "" : config.placeholder}
                className="w-full h-28 bg-transparent text-foreground placeholder:text-muted-foreground 
                  resize-none outline-none font-body text-base leading-relaxed"
                autoFocus
              />

              {mediaPreview && (
                <div className="relative rounded-xl overflow-hidden">
                  {mediaType === "video" ? (
                    <video src={mediaPreview} className="w-full max-h-48 object-cover rounded-xl" controls />
                  ) : (
                    <img src={mediaPreview} alt="preview" className="w-full max-h-48 object-cover rounded-xl" />
                  )}
                  <button onClick={removeMedia}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/60 text-background hover:bg-foreground/80 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {uploading && (
                <div className="space-y-1">
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full gradient-sunset transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground text-center">Uploading...</p>
                </div>
              )}

              {showCapsule && <MemoryCapsule onSetDate={setUnlockAt} selectedDate={unlockAt} />}

              <div className="flex items-center justify-between pt-2 border-t border-border/50">
                <div className="flex items-center gap-1">
                  <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileSelect} />
                  <button onClick={() => fileInputRef.current?.click()}
                    className="p-2 rounded-lg hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors" title="Add photo">
                    <ImagePlus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.accept = "video/*";
                        fileInputRef.current.click();
                        setTimeout(() => { if (fileInputRef.current) fileInputRef.current.accept = "image/*,video/*"; }, 100);
                      }
                    }}
                    className="p-2 rounded-lg hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors" title="Add video">
                    <Video className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setShowCapsule(!showCapsule)}
                    className={`p-2 rounded-lg transition-colors ${showCapsule || unlockAt ? "text-primary bg-blush" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}
                    title="Memory Capsule">
                    <Lock className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIsShared(!isShared)}
                    className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition-colors
                      ${isShared ? 'bg-sage text-secondary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                    <Share2 className="w-3.5 h-3.5" />
                    {isShared ? 'Shared' : 'Private'}
                  </button>
                </div>
                <button
                  onClick={handleSave}
                  disabled={(!text.trim() && !mediaFile) || createEntry.isPending || uploading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full gradient-sunset 
                    text-primary-foreground font-medium text-sm shadow-soft
                    hover:shadow-glow transition-all duration-300 
                    disabled:opacity-40 disabled:cursor-not-allowed">
                  {(createEntry.isPending || uploading) ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {uploading ? "Uploading..." : createEntry.isPending ? "Saving..." : unlockAt ? "Seal 🔒" : "Save"}
                </button>
              </div>
            </>
          )}

          {saved && !aiCompanion.loading && (
            <button
              onClick={handleClose}
              className="w-full py-3 rounded-xl border border-border/50 text-sm font-medium 
                text-muted-foreground hover:text-foreground transition-colors">
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuickEntry;
