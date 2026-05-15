import { useMemo, useState } from "react";
import {
  ChevronLeft,
  Mail,
  Plus,
  FolderPlus,
  Trash2,
  MoveRight,
  PenLine,
  X,
  Eye,
} from "lucide-react";
import { useEntries, useDeleteEntry, useUpdateEntry } from "@/hooks/useEntries";
import { useFolders, useCreateFolder, useDeleteFolder, ensureTemplateFolder } from "@/hooks/useFolders";
import { JOURNAL_TEMPLATES, decodeJournalTags, encodeJournalTags, getTemplate } from "@/lib/journalThemes";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import JournalComposer from "./JournalComposer";
import BlockRenderer from "./journal/BlockRenderer";
import { getWallpaper } from "@/lib/wallpapers";
import type { Block } from "@/lib/blocks";
import type { Database } from "@/integrations/supabase/types";
import { toast } from "sonner";

interface Props {
  onClose: () => void;
}

type FolderCard = {
  id: string; // either real folder id, or `tmpl:<key>` placeholder for unwritten templates
  name: string;
  emoji: string;
  templateKey: string | null;
  realFolderId: string | null;
  count: number;
  isCustom: boolean;
};

type JournalEntry = Database["public"]["Tables"]["journal_entries"]["Row"];

const LettersView = ({ onClose }: Props) => {
  const { user } = useAuth();
  const { data: entries } = useEntries();
  const { data: folders } = useFolders();
  const createFolder = useCreateFolder();
  const deleteFolder = useDeleteFolder();
  const updateEntry = useUpdateEntry();
  const deleteEntry = useDeleteEntry();

  const [openId, setOpenId] = useState<string | null>(null);
  const [composerTemplate, setComposerTemplate] = useState<string | null>(null);
  const [composerFolderId, setComposerFolderId] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [viewingEntry, setViewingEntry] = useState<JournalEntry | null>(null);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmoji, setNewEmoji] = useState("📁");
  const [moveEntryId, setMoveEntryId] = useState<string | null>(null);

  const cards: FolderCard[] = useMemo(() => {
    const all = entries || [];
    const list: FolderCard[] = [];

    // Template folders (always show all 8, even when empty)
    JOURNAL_TEMPLATES.forEach((t) => {
      const real = (folders || []).find((f) => f.template_key === t.id);
      const count = all.filter((e) => {
        if (real && e.folder_id === real.id) return true;
        // Fallback: tag match (handles older entries without folder_id)
        const dec = decodeJournalTags(e.tags);
        return dec.templateId === t.id && !e.folder_id;
      }).length;
      list.push({
        id: real?.id || `tmpl:${t.id}`,
        name: t.name,
        emoji: t.emoji,
        templateKey: t.id,
        realFolderId: real?.id || null,
        count,
        isCustom: false,
      });
    });

    // Custom folders
    (folders || [])
      .filter((f) => !f.template_key)
      .forEach((f) => {
        const count = all.filter((e) => e.folder_id === f.id).length;
        list.push({
          id: f.id,
          name: f.name,
          emoji: f.emoji || "📁",
          templateKey: null,
          realFolderId: f.id,
          count,
          isCustom: true,
        });
      });

    return list;
  }, [entries, folders]);

  const openCard = openId ? cards.find((c) => c.id === openId) : null;

  const folderEntries = useMemo(() => {
    if (!openCard) return [];
    const all = entries || [];
    if (openCard.isCustom && openCard.realFolderId) {
      return all.filter((e) => e.folder_id === openCard.realFolderId);
    }
    // Template folder
    return all.filter((e) => {
      if (openCard.realFolderId && e.folder_id === openCard.realFolderId) return true;
      const dec = decodeJournalTags(e.tags);
      return dec.templateId === openCard.templateKey && !e.folder_id;
    });
  }, [openCard, entries]);

  const handleCreateFolder = async () => {
    const name = newName.trim();
    if (!name) {
      toast.error("Name your folder");
      return;
    }
    await createFolder.mutateAsync({ name, emoji: newEmoji });
    toast.success("Folder created");
    setShowNewFolder(false);
    setNewName("");
    setNewEmoji("📁");
  };

  const handleWriteIn = async (card: FolderCard) => {
    setComposerFolderId(card.realFolderId);
    setComposerTemplate(card.templateKey || "blank");
  };

  const moveEntry = async (entryId: string, target: FolderCard) => {
    if (!user) return;
    let folderId = target.realFolderId;
    let tagsTpl = target.templateKey;
    // Ensure the destination folder exists in DB
    if (!folderId) {
      if (target.templateKey) {
        const t = getTemplate(target.templateKey);
        folderId = await ensureTemplateFolder(user.id, t.id, t.name, t.emoji);
      } else {
        toast.error("Pick a folder");
        return;
      }
    }
    // Re-encode tags to keep template alignment
    const entry = (entries || []).find((e) => e.id === entryId);
    const dec = decodeJournalTags(entry?.tags);
    const newTags = encodeJournalTags(dec.themeId, tagsTpl || dec.templateId, dec.extra);
    await updateEntry.mutateAsync({ id: entryId, folderId, tags: newTags });
    toast.success(`Moved to ${target.emoji} ${target.name}`);
    setMoveEntryId(null);
  };

  return (
    <div className="fixed inset-0 z-40 bg-background overflow-y-auto">
      <div className="max-w-2xl mx-auto p-5 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => (openCard ? setOpenId(null) : onClose())}
            className="p-2 rounded-xl hover:bg-muted/50"
          >
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="text-center">
            <h1 className="font-display text-xl font-bold text-foreground">
              {openCard ? `${openCard.emoji} ${openCard.name}` : "💌 Letters"}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {openCard
                ? `${folderEntries.length} ${folderEntries.length === 1 ? "letter" : "letters"}`
                : "Your folders & saved letters"}
            </p>
          </div>
          <button
            onClick={() =>
              openCard ? handleWriteIn(openCard) : setShowNewFolder(true)
            }
            className="p-2 rounded-xl bg-primary text-primary-foreground"
            title={openCard ? "Write in this folder" : "New folder"}
          >
            {openCard ? <PenLine className="w-5 h-5" /> : <FolderPlus className="w-5 h-5" />}
          </button>
        </div>

        {/* Folder grid */}
        {!openCard && (
          <>
            {showNewFolder && (
              <div className="glass border border-border/50 rounded-2xl p-4 space-y-2 animate-fade-in-up">
                <p className="text-xs font-medium text-foreground">New folder</p>
                <div className="flex gap-2">
                  <input
                    value={newEmoji}
                    onChange={(e) => setNewEmoji(e.target.value.slice(0, 2))}
                    className="w-14 text-center bg-muted/50 rounded-xl px-2 py-2 text-lg outline-none"
                    maxLength={2}
                  />
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Folder name"
                    className="flex-1 bg-muted/50 rounded-xl px-3 py-2 text-sm outline-none text-foreground"
                    maxLength={40}
                    autoFocus
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setShowNewFolder(false)}
                    className="px-3 py-1.5 rounded-full text-xs text-muted-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateFolder}
                    className="px-4 py-1.5 rounded-full gradient-sunset text-primary-foreground text-xs font-medium"
                  >
                    Create
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {cards.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setOpenId(c.id)}
                  className="group relative glass border border-border/50 rounded-2xl p-4 flex flex-col items-start gap-2 hover:shadow-soft hover:border-primary/30 transition-all text-left"
                >
                  <div className="text-3xl">{c.emoji}</div>
                  <div className="min-w-0 w-full">
                    <p className="font-display font-semibold text-foreground text-sm truncate">
                      {c.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {c.count} {c.count === 1 ? "letter" : "letters"}
                      {c.isCustom ? " · custom" : ""}
                    </p>
                  </div>
                  {c.isCustom && c.realFolderId && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete folder "${c.name}"? Letters inside will not be deleted.`)) {
                          deleteFolder.mutate(c.realFolderId!);
                        }
                      }}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-destructive/10"
                    >
                      <Trash2 className="w-3 h-3 text-muted-foreground" />
                    </button>
                  )}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Entries inside a folder */}
        {openCard && (
          <div className="space-y-2">
            {folderEntries.length === 0 ? (
              <div className="text-center py-12 glass border border-border/50 rounded-2xl">
                <Mail className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground font-display text-lg">No letters yet</p>
                <button
                  onClick={() => handleWriteIn(openCard)}
                  className="mt-3 px-4 py-2 rounded-full gradient-sunset text-primary-foreground text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Write the first one
                </button>
              </div>
            ) : (
              folderEntries.map((e) => (
                <div
                  key={e.id}
                  className="glass border border-border/50 rounded-2xl p-4 hover:shadow-soft transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      {e.title && (
                        <p className="font-display font-semibold text-foreground text-sm truncate">
                          {e.title}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground line-clamp-3 whitespace-pre-wrap">
                        {e.content}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-1.5">
                        {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        onClick={() => setViewingEntry(e)}
                        className="p-1.5 rounded-lg hover:bg-muted/50"
                        title="View letter"
                      >
                        <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                      <button
                        onClick={() => setEditingEntry(e)}
                        className="p-1.5 rounded-lg hover:bg-muted/50"
                        title="Edit letter"
                      >
                        <PenLine className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                      <button
                        onClick={() => setMoveEntryId(moveEntryId === e.id ? null : e.id)}
                        className="p-1.5 rounded-lg hover:bg-muted/50"
                        title="Move to folder"
                      >
                        <MoveRight className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm("Delete this letter?")) deleteEntry.mutate(e.id);
                        }}
                        className="p-1.5 rounded-lg hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                    </div>
                  </div>

                  {moveEntryId === e.id && (
                    <div className="mt-3 p-2 rounded-xl bg-muted/40 border border-border/40 animate-fade-in-up">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                          Move to
                        </p>
                        <button onClick={() => setMoveEntryId(null)} className="p-0.5">
                          <X className="w-3 h-3 text-muted-foreground" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {cards
                          .filter((c) => c.id !== openCard.id)
                          .map((c) => (
                            <button
                              key={c.id}
                              onClick={() => moveEntry(e.id, c)}
                              className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-background hover:bg-primary hover:text-primary-foreground text-left text-xs"
                            >
                              <span>{c.emoji}</span>
                              <span className="truncate">{c.name}</span>
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <JournalComposer
        isOpen={composerTemplate !== null || editingEntry !== null}
        onClose={() => { setComposerTemplate(null); setComposerFolderId(null); setEditingEntry(null); }}
        variant="letter"
        initialTemplate={composerTemplate || undefined}
        initialFolderId={composerFolderId}
        editEntry={editingEntry}
      />
      {viewingEntry && <LetterReader entry={viewingEntry} onClose={() => setViewingEntry(null)} onEdit={() => { setEditingEntry(viewingEntry); setViewingEntry(null); }} />}
    </div>
  );
};

const LetterReader = ({ entry, onClose, onEdit }: { entry: JournalEntry; onClose: () => void; onEdit: () => void }) => {
  const decoded = decodeJournalTags(entry.tags);
  const wallpaper = getWallpaper(decoded.themeId);
  const template = getTemplate(decoded.templateId);
  const blocks = (entry as any).blocks as Block[] | null;

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
      <div className="max-w-2xl mx-auto min-h-full flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border/40 bg-background/95 backdrop-blur-xl sticky top-0 z-10">
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted/50">
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <p className="font-display text-sm font-semibold text-foreground">{template.emoji} {template.name}</p>
          <button onClick={onEdit} className="p-2 rounded-xl bg-primary text-primary-foreground">
            <PenLine className="w-4 h-4" />
          </button>
        </div>
        <div className={`relative flex-1 ${wallpaper.surfaceClass} p-6`} style={wallpaper.surfaceStyle}>
          {wallpaper.overlayClass && <span className={`wp-overlay ${wallpaper.overlayClass}`} />}
          <article className="relative z-10 space-y-4">
            {entry.title && <h1 className={`${wallpaper.fontClass} ${wallpaper.textClass} text-3xl font-bold`}>{entry.title}</h1>}
            {blocks?.length ? (
              <BlockRenderer blocks={blocks} textClass={wallpaper.textClass} fontClass={wallpaper.fontClass} />
            ) : (
              <p className={`${wallpaper.fontClass} ${wallpaper.textClass} whitespace-pre-wrap leading-relaxed`}>{entry.content}</p>
            )}
          </article>
        </div>
      </div>
    </div>
  );
};

export default LettersView;