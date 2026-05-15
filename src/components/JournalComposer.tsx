import { useEffect, useState } from "react";
import { X, Send, Loader2, Share2, ChevronLeft, Mail, Palette } from "lucide-react";
import { JOURNAL_TEMPLATES, getTemplate, encodeJournalTags, decodeJournalTags } from "@/lib/journalThemes";
import { getWallpaper } from "@/lib/wallpapers";
import { useCreateEntry, useUpdateEntry } from "@/hooks/useEntries";
import { ensureTemplateFolder } from "@/hooks/useFolders";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { z } from "zod";
import BlockEditor, { BlockToolbar } from "./journal/BlockEditor";
import WallpaperPicker from "./journal/WallpaperPicker";
import { Block, blocksToPlainText, emptyDoc } from "@/lib/blocks";
import type { Database } from "@/integrations/supabase/types";

type JournalEntry = Database["public"]["Tables"]["journal_entries"]["Row"];
type EntryType = Database["public"]["Enums"]["entry_type"];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialTheme?: string;
  initialTemplate?: string;
  initialFolderId?: string | null;
  editEntry?: JournalEntry | null;
  entryType?: EntryType;
  // "letter" forces the letter template + dreamy paper; default journal otherwise
  variant?: "journal" | "letter";
}

const contentSchema = z
  .string()
  .trim()
  .min(1, "Write something first")
  .max(20000, "Entry is too long");
const titleSchema = z.string().trim().max(120).optional();

const JournalComposer = ({
  isOpen,
  onClose,
  initialTheme,
  initialTemplate,
  initialFolderId,
  editEntry,
  entryType = "thoughts",
  variant = "journal",
}: Props) => {
  const isLetter = variant === "letter";
  const [step, setStep] = useState<"template" | "write">(
    initialTemplate || editEntry ? "write" : "template"
  );
  const editTags = editEntry ? decodeJournalTags(editEntry.tags) : null;
  const [themeId, setThemeId] = useState(initialTheme || editTags?.themeId || (isLetter ? "sakura" : "kraft"));
  const [templateId, setTemplateId] = useState(initialTemplate || editTags?.templateId || (isLetter ? "letter" : "blank"));
  const [title, setTitle] = useState(editEntry?.title || "");
  const [blocks, setBlocks] = useState<Block[]>(() => ((editEntry as any)?.blocks as Block[] | null) || [{ id: crypto.randomUUID(), type: "text", text: editEntry?.content || "" }]);
  const [isShared, setIsShared] = useState(!!editEntry?.is_shared);
  const [showWallpaper, setShowWallpaper] = useState(false);

  const createEntry = useCreateEntry();
  const updateEntry = useUpdateEntry();
  const { user } = useAuth();

  const wallpaper = getWallpaper(themeId);
  const template = getTemplate(templateId);

  useEffect(() => {
    if (!isOpen) return;
    const tags = editEntry ? decodeJournalTags(editEntry.tags) : null;
    setStep(initialTemplate || editEntry ? "write" : "template");
    setThemeId(initialTheme || tags?.themeId || (isLetter ? "sakura" : "kraft"));
    setTemplateId(initialTemplate || tags?.templateId || (isLetter ? "letter" : "blank"));
    setTitle(editEntry?.title || "");
    setBlocks(((editEntry as any)?.blocks as Block[] | null) || (editEntry?.content ? [{ id: crypto.randomUUID(), type: "text", text: editEntry.content }] : emptyDoc()));
    setIsShared(!!editEntry?.is_shared);
    setShowWallpaper(false);
  }, [isOpen, editEntry?.id, initialTemplate, initialTheme, isLetter]);

  if (!isOpen) return null;

  const reset = () => {
    setStep("template");
    setThemeId(isLetter ? "sakura" : "kraft");
    setTemplateId(isLetter ? "letter" : "blank");
    setTitle("");
    setBlocks(emptyDoc());
    setIsShared(false);
    setShowWallpaper(false);
  };

  const handleSave = async () => {
    const plain = blocksToPlainText(blocks);
    const parsed = contentSchema.safeParse(plain);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    const titleParsed = titleSchema.safeParse(title);
    if (!titleParsed.success) {
      toast.error("Title too long");
      return;
    }
    try {
      // Auto-folder by template, unless a custom destination was explicitly provided.
      let folderId: string | undefined | null = initialFolderId ?? editEntry?.folder_id ?? undefined;
      if (user) {
        try {
          const tmpl = getTemplate(templateId);
          if (!folderId) folderId = await ensureTemplateFolder(user.id, tmpl.id, tmpl.name, tmpl.emoji);
        } catch {
          /* non-fatal */
        }
      }

      // Use first image block as cover for the entry card
      const firstImage = blocks.find((b) => b.type === "image" && b.url);

      const tags = encodeJournalTags(themeId, templateId, isLetter ? ["letter"] : []);
      if (editEntry) {
        await updateEntry.mutateAsync({
          id: editEntry.id,
          content: parsed.data,
          title: titleParsed.data || null,
          isShared,
          mediaUrl: firstImage?.url || null,
          mediaType: firstImage ? "image" : null,
          tags,
          folderId,
          blocks,
        });
      } else {
        await createEntry.mutateAsync({
          entryType: editEntry?.entry_type || entryType,
          content: parsed.data,
          title: titleParsed.data || undefined,
          isShared,
          mediaUrl: firstImage?.url,
          mediaType: firstImage ? "image" : undefined,
          tags,
          folderId: folderId || undefined,
          blocks,
        });
      }
      toast.success(editEntry ? "Updated ✨" : isLetter ? "Letter sealed in your folder 💌" : "Saved to your journal ✨");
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
            else { reset(); onClose(); }
          }}
          className="p-2 rounded-xl hover:bg-muted/50"
        >
          {step === "template" ? <X className="w-5 h-5 text-foreground" /> : <ChevronLeft className="w-5 h-5 text-foreground" />}
        </button>
        <p className="font-display text-sm font-semibold text-foreground">
          {isLetter ? "Write a Letter" : "New Journal Entry"}
        </p>
        {step === "write" ? (
          <button
            onClick={() => setShowWallpaper((s) => !s)}
            className="p-2 rounded-xl hover:bg-muted/50"
            title="Change wallpaper"
          >
            <Palette className="w-5 h-5 text-foreground" />
          </button>
        ) : (
          <div className="w-9" />
        )}
      </div>

      {/* Step 1 — pick template */}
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

      {/* Step 2 — write on themed paper */}
      {step === "write" && (
        <div className="flex-1 overflow-y-auto animate-fade-in-up">
          <div
            className={`relative min-h-full ${wallpaper.surfaceClass} px-5 py-6`}
            style={wallpaper.surfaceStyle}
          >
            {wallpaper.overlayClass && <span className={`wp-overlay ${wallpaper.overlayClass}`} />}
            <div className="relative z-10 max-w-2xl mx-auto space-y-4">
              {showWallpaper && (
                <div className="bg-background/90 backdrop-blur-sm rounded-2xl p-4 border border-border/50 shadow-soft animate-fade-in-up">
                  <p className="font-display text-sm font-semibold mb-2 text-foreground">Wallpaper</p>
                  <WallpaperPicker selectedId={themeId} onSelect={setThemeId} />
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-xl">{wallpaper.emoji}</span>
                <span className={`text-xs ${wallpaper.textClass} opacity-70`}>
                  {wallpaper.name} · {template.emoji} {template.name}
                </span>
              </div>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Untitled"
                maxLength={120}
                className={`w-full bg-transparent outline-none ${wallpaper.fontClass} ${wallpaper.textClass} text-3xl font-bold placeholder:opacity-30`}
              />

              <BlockEditor
                blocks={blocks}
                onChange={setBlocks}
                textClass={wallpaper.textClass}
                fontClass={wallpaper.fontClass}
              />

              {isLetter && (
                <div className={`p-3 rounded-xl bg-background/40 border border-border/40 flex items-center gap-2 text-xs ${wallpaper.textClass}`}>
                  <Mail className="w-3.5 h-3.5" />
                  This will be saved in your <strong>Letters</strong> folder.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer (write step only) */}
      {step === "write" && (
        <div className="border-t border-border/40 bg-background px-4 pt-2 pb-3 shrink-0 space-y-2">
          <BlockToolbar blocks={blocks} onChange={setBlocks} />
          <div className="flex items-center gap-2">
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
            disabled={createEntry.isPending || blocks.every((b) => !b.text && !b.url && !b.emoji)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full gradient-sunset text-primary-foreground font-medium text-sm shadow-soft disabled:opacity-40"
          >
            {createEntry.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {isLetter ? "Send letter" : "Save"}
          </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default JournalComposer;
