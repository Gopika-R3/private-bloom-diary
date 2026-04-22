import { useState, useRef } from "react";
import { X, Send, Loader2, ImagePlus, Share2, Check, ChevronLeft, Lock } from "lucide-react";
import { JOURNAL_THEMES, JOURNAL_TEMPLATES, getTheme, getTemplate, encodeJournalTags } from "@/lib/journalThemes";
import { useCreateEntry } from "@/hooks/useEntries";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { toast } from "sonner";
import { z } from "zod";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialTheme?: string;
  initialTemplate?: string;
  // "memory_capsule" inserts as dreams type with unlock_at; default journal as thoughts (kept for back-compat)
  variant?: "journal" | "memory_capsule";
}

const contentSchema = z
  .string()
  .trim()
  .min(1, "Write something first")
  .max(10000, "Entry is too long");
const titleSchema = z.string().trim().max(120).optional();

const JournalComposer = ({
  isOpen,
  onClose,
  initialTheme,
  initialTemplate,
  variant = "journal",
}: Props) => {
  const [step, setStep] = useState<"theme" | "template" | "write">(
    initialTheme && initialTemplate ? "write" : "theme"
  );
  const [themeId, setThemeId] = useState(initialTheme || "kraft");
  const [templateId, setTemplateId] = useState(initialTemplate || "blank");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [isShared, setIsShared] = useState(false);
  const [unlockAt, setUnlockAt] = useState<string>("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createEntry = useCreateEntry();
  const { uploadMedia, uploading, progress } = useMediaUpload();

  const theme = getTheme(themeId);
  const template = getTemplate(templateId);

  if (!isOpen) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error("File too large (max 50MB)");
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const isVideo = ["mp4", "mov", "webm", "avi"].includes(ext);
    setMediaFile(file);
    setMediaType(isVideo ? "video" : "image");
    const reader = new FileReader();
    reader.onload = () => setMediaPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const reset = () => {
    setStep("theme");
    setThemeId("kraft");
    setTemplateId("blank");
    setTitle("");
    setText("");
    setIsShared(false);
    setUnlockAt("");
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    const parsed = contentSchema.safeParse(text);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    const titleParsed = titleSchema.safeParse(title);
    if (!titleParsed.success) {
      toast.error("Title too long");
      return;
    }
    if (variant === "memory_capsule" && !unlockAt) {
      toast.error("Pick an unlock date for your capsule");
      return;
    }

    try {
      let mediaUrl: string | undefined;
      let uploadedType: string | undefined;
      if (mediaFile) {
        const r = await uploadMedia(mediaFile);
        if (r) {
          mediaUrl = r.url;
          uploadedType = r.type;
        }
      }
      await createEntry.mutateAsync({
        entryType: variant === "memory_capsule" ? "dreams" : "thoughts",
        content: parsed.data,
        title: titleParsed.data || undefined,
        isShared,
        mediaUrl,
        mediaType: uploadedType,
        tags: encodeJournalTags(themeId, templateId, variant === "memory_capsule" ? ["capsule"] : []),
        unlockAt: variant === "memory_capsule" ? unlockAt : undefined,
      });
      toast.success(variant === "memory_capsule" ? "Sealed for the future ✨" : "Saved to your journal ✨");
      reset();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Could not save");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 shrink-0">
        <button
          onClick={() => {
            if (step === "write") setStep("template");
            else if (step === "template") setStep("theme");
            else { reset(); onClose(); }
          }}
          className="p-2 rounded-xl hover:bg-muted/50"
        >
          {step === "theme" ? <X className="w-5 h-5 text-foreground" /> : <ChevronLeft className="w-5 h-5 text-foreground" />}
        </button>
        <p className="font-display text-sm font-semibold text-foreground">
          {variant === "memory_capsule" ? "Memory Capsule" : "New Journal Entry"}
        </p>
        <div className="w-9" />
      </div>

      {/* Step 1 — pick paper theme */}
      {step === "theme" && (
        <div className="flex-1 overflow-y-auto p-5 space-y-4 animate-fade-in-up">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">Choose your paper</h2>
            <p className="text-sm text-muted-foreground">Set the mood of today's page</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {JOURNAL_THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => { setThemeId(t.id); setStep("template"); }}
                className={`relative aspect-[4/5] rounded-2xl ${t.paperClass} p-4 flex flex-col justify-between text-left shadow-soft hover:scale-[1.02] active:scale-95 transition-all border-2 ${themeId === t.id ? "border-primary" : "border-transparent"}`}
              >
                <span className="text-3xl">{t.emoji}</span>
                <div>
                  <p className={`font-display font-semibold ${t.textClass}`}>{t.name}</p>
                  <p className={`text-[10px] ${t.textClass} opacity-70 ${t.fontClass}`}>The quick brown fox</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2 — pick template */}
      {step === "template" && (
        <div className="flex-1 overflow-y-auto p-5 space-y-4 animate-fade-in-up">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">What's today about?</h2>
            <p className="text-sm text-muted-foreground">Pick a template — or just free-write</p>
          </div>
          <div className="space-y-2">
            {JOURNAL_TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTemplateId(t.id); setStep("write"); }}
                className={`w-full flex items-center gap-3 p-4 rounded-2xl glass border transition-all hover:shadow-soft text-left ${templateId === t.id ? "border-primary" : "border-border/50"}`}
              >
                <span className="text-2xl">{t.emoji}</span>
                <div className="flex-1">
                  <p className="font-display font-semibold text-foreground">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3 — write on themed paper */}
      {step === "write" && (
        <div className="flex-1 overflow-y-auto animate-fade-in-up">
          <div className={`min-h-full ${theme.paperClass} px-5 py-6`}>
            <div className="max-w-lg mx-auto space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">{theme.emoji}</span>
                <span className={`text-xs ${theme.textClass} opacity-70`}>{theme.name} · {template.emoji} {template.name}</span>
              </div>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title (optional)"
                maxLength={120}
                className={`w-full bg-transparent outline-none ${theme.fontClass} ${theme.textClass} text-2xl font-bold placeholder:opacity-40`}
              />

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={template.prompts.join("\n\n")}
                rows={14}
                maxLength={10000}
                autoFocus
                className={`w-full bg-transparent outline-none resize-none ${theme.fontClass} ${theme.textClass} text-base leading-relaxed placeholder:opacity-40`}
              />

              {mediaPreview && (
                <div className="relative rounded-xl overflow-hidden">
                  {mediaType === "video"
                    ? <video src={mediaPreview} className="w-full max-h-60 object-cover" controls />
                    : <img src={mediaPreview} alt="" className="w-full max-h-60 object-cover" />}
                  <button
                    onClick={() => { setMediaFile(null); setMediaPreview(null); setMediaType(null); }}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/60 text-background"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {variant === "memory_capsule" && (
                <div className={`p-3 rounded-xl bg-background/40 border border-border/40 space-y-2`}>
                  <label className={`flex items-center gap-2 text-xs font-medium ${theme.textClass}`}>
                    <Lock className="w-3.5 h-3.5" /> Unlocks on
                  </label>
                  <input
                    type="date"
                    min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                    value={unlockAt}
                    onChange={(e) => setUnlockAt(e.target.value)}
                    className={`w-full bg-transparent outline-none ${theme.textClass} text-sm`}
                  />
                </div>
              )}

              {uploading && (
                <div className="h-1.5 rounded-full bg-foreground/10 overflow-hidden">
                  <div className="h-full gradient-sunset transition-all" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer (write step only) */}
      {step === "write" && (
        <div className="border-t border-border/40 bg-background px-4 py-3 flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleFile}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 rounded-xl hover:bg-muted/50 text-muted-foreground"
          >
            <ImagePlus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsShared((s) => !s)}
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-full transition-colors ${isShared ? "bg-sage text-secondary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Share2 className="w-3.5 h-3.5" />
            {isShared ? "Shared with circle" : "Private"}
          </button>
          <div className="flex-1" />
          <button
            onClick={handleSave}
            disabled={createEntry.isPending || uploading || !text.trim()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full gradient-sunset text-primary-foreground font-medium text-sm shadow-soft disabled:opacity-40"
          >
            {createEntry.isPending || uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {variant === "memory_capsule" ? "Seal capsule" : "Save"}
          </button>
        </div>
      )}
    </div>
  );
};

export default JournalComposer;
