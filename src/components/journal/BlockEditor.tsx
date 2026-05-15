import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Trash2,
  Plus,
  ChevronRight,
  ChevronDown,
  ImagePlus,
  X,
  Smile,
  FileVideo,
  Paperclip,
  FileText,
} from "lucide-react";
import EmojiPicker, { EmojiStyle, Theme as EmojiTheme } from "emoji-picker-react";
import { Block, BlockType, newBlock, SLASH_ITEMS } from "@/lib/blocks";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { useTheme } from "@/hooks/useTheme";
import { searchGifs, TenorGif } from "@/lib/chatExtras";
import { toast } from "sonner";

interface Props {
  blocks: Block[];
  onChange: (b: Block[]) => void;
  textClass?: string;
  fontClass?: string;
}

const BlockEditor = ({ blocks, onChange, textClass = "", fontClass = "" }: Props) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );
  const [slashOpenFor, setSlashOpenFor] = useState<string | null>(null);
  const [stickerOpenFor, setStickerOpenFor] = useState<string | null>(null);
  const { theme } = useTheme();

  const update = (id: string, patch: Partial<Block>) =>
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const remove = (id: string) => {
    const next = blocks.filter((b) => b.id !== id);
    onChange(next.length ? next : [newBlock("text")]);
  };

  const insertAfter = (id: string, type: BlockType, partial: Partial<Block> = {}) => {
    const idx = blocks.findIndex((b) => b.id === id);
    const block = newBlock(type, partial);
    const next = [...blocks];
    next.splice(idx + 1, 0, block);
    onChange(next);
    setTimeout(() => {
      document.querySelector<HTMLElement>(`[data-block="${block.id}"] [contenteditable]`)?.focus();
    }, 30);
  };

  const replaceType = (id: string, type: BlockType) => {
    const old = blocks.find((b) => b.id === id);
    if (!old) return;
    update(id, { ...newBlock(type), text: old.text || "" });
    setSlashOpenFor(null);
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = blocks.findIndex((b) => b.id === active.id);
    const newIdx = blocks.findIndex((b) => b.id === over.id);
    onChange(arrayMove(blocks, oldIdx, newIdx));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-1">
          {blocks.map((b) => (
            <SortableBlock
              key={b.id}
              block={b}
              textClass={textClass}
              fontClass={fontClass}
              update={(patch) => update(b.id, patch)}
              remove={() => remove(b.id)}
              insertAfter={(type, partial) => insertAfter(b.id, type, partial)}
              openSlash={() => setSlashOpenFor(b.id)}
              isSlashOpen={slashOpenFor === b.id}
              closeSlash={() => setSlashOpenFor(null)}
              replaceType={(type) => replaceType(b.id, type)}
              openSticker={() => setStickerOpenFor(b.id)}
              isStickerOpen={stickerOpenFor === b.id}
              closeSticker={() => setStickerOpenFor(null)}
              emojiTheme={theme === "dark" ? EmojiTheme.DARK : EmojiTheme.LIGHT}
            />
          ))}
          {/* Tail "+" to add a new text block */}
          <button
            type="button"
            onClick={() => {
              const last = blocks[blocks.length - 1];
              insertAfter(last.id, "text");
            }}
            className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg opacity-40 hover:opacity-100 hover:bg-foreground/5 transition-opacity text-sm ${textClass}`}
          >
            <Plus className="w-4 h-4" />
            Add a block
          </button>
        </div>
      </SortableContext>
    </DndContext>
  );
};

/* ---------------------------------------------------------------- Bottom toolbar */

export function BlockToolbar({
  blocks,
  onChange,
}: {
  blocks: Block[];
  onChange: (b: Block[]) => void;
}) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const { theme } = useTheme();
  const insert = (type: BlockType) => {
    const last = blocks[blocks.length - 1];
    // If the last block is empty text, replace it; otherwise append.
    if (last && last.type === "text" && !last.text) {
      const next = [...blocks];
      next[next.length - 1] = newBlock(type, { id: last.id });
      onChange(next);
    } else {
      onChange([...blocks, newBlock(type)]);
    }
    setTimeout(() => {
      const all = document.querySelectorAll<HTMLElement>("[data-block] [contenteditable]");
      all[all.length - 1]?.focus();
    }, 30);
  };

  const insertEmoji = (emoji: string) => {
    // Append emoji to the last text-like block, or create a new text block.
    const idx = [...blocks]
      .map((b, i) => ({ b, i }))
      .reverse()
      .find(({ b }) =>
        ["text", "h1", "h2", "h3", "bullet", "numbered", "todo", "toggle", "quote", "callout"].includes(
          b.type
        )
      );
    if (idx) {
      const next = blocks.map((b, i) =>
        i === idx.i ? { ...b, text: (b.text || "") + emoji } : b
      );
      onChange(next);
    } else {
      onChange([...blocks, newBlock("text", { text: emoji })]);
    }
  };

  return (
    <div className="relative">
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
        <button
          type="button"
          onClick={() => setEmojiOpen((o) => !o)}
          title="Insert emoji"
          className="shrink-0 min-w-[2.25rem] h-9 px-2 rounded-xl bg-background/70 backdrop-blur border border-border/50 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors flex items-center gap-1.5 text-xs font-medium text-foreground"
        >
          <Smile className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Emoji</span>
        </button>
        {SLASH_ITEMS.map((i) => (
          <button
            key={i.type}
            type="button"
            onClick={() => insert(i.type)}
            title={i.label}
            className="shrink-0 min-w-[2.25rem] h-9 px-2 rounded-xl bg-background/70 backdrop-blur border border-border/50 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors flex items-center gap-1.5 text-xs font-medium text-foreground"
          >
            <span className="font-mono text-[11px]">{i.icon}</span>
            <span className="hidden sm:inline">{i.label}</span>
          </button>
        ))}
      </div>
      {emojiOpen && (
        <div className="absolute bottom-full mb-2 left-0 z-40 shadow-glow rounded-2xl overflow-hidden">
          <EmojiPicker
            theme={theme === "dark" ? EmojiTheme.DARK : EmojiTheme.LIGHT}
            emojiStyle={EmojiStyle.NATIVE}
            width={320}
            height={380}
            onEmojiClick={(e) => {
              insertEmoji(e.emoji);
              setEmojiOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Sortable */

function SortableBlock(props: {
  block: Block;
  textClass: string;
  fontClass: string;
  update: (p: Partial<Block>) => void;
  remove: () => void;
  insertAfter: (type: BlockType, partial?: Partial<Block>) => void;
  openSlash: () => void;
  isSlashOpen: boolean;
  closeSlash: () => void;
  replaceType: (type: BlockType) => void;
  openSticker: () => void;
  isStickerOpen: boolean;
  closeSticker: () => void;
  emojiTheme: EmojiTheme;
}) {
  const { block } = props;
  const sortable = useSortable({ id: block.id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
  };

  return (
    <div
      ref={sortable.setNodeRef}
      style={style}
      data-block={block.id}
      className={`group relative flex items-start gap-1 ${
        sortable.isDragging ? "opacity-50" : ""
      }`}
    >
      {/* Drag handle + add */}
      <div className="flex flex-col items-center pt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={props.openSlash}
          className="p-0.5 rounded hover:bg-foreground/10"
          title="Add block / change type"
        >
          <Plus className="w-3.5 h-3.5 opacity-60" />
        </button>
        <button
          type="button"
          {...sortable.listeners}
          {...sortable.attributes}
          className="p-0.5 rounded hover:bg-foreground/10 cursor-grab active:cursor-grabbing"
          title="Drag to reorder"
        >
          <GripVertical className="w-3.5 h-3.5 opacity-60" />
        </button>
      </div>

      {/* Block body */}
      <div className="flex-1 min-w-0 relative">
        <BlockBody {...props} />

        {/* Slash menu */}
        {props.isSlashOpen && (
          <SlashMenu
            onPick={(t) => {
              if (!block.text || block.text === "") {
                props.replaceType(t);
              } else {
                props.insertAfter(t);
                props.closeSlash();
              }
            }}
            onClose={props.closeSlash}
          />
        )}

        {/* Sticker / emoji picker */}
        {props.isStickerOpen && (
          <div className="absolute z-30 mt-2 left-0 shadow-glow rounded-2xl overflow-hidden">
            <EmojiPicker
              theme={props.emojiTheme}
              emojiStyle={EmojiStyle.NATIVE}
              width={320}
              height={380}
              onEmojiClick={(e) => {
                props.update({ emoji: e.emoji });
                props.closeSticker();
              }}
            />
          </div>
        )}
      </div>

      {/* Per-block tools */}
      <button
        type="button"
        onClick={props.remove}
        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 mt-1"
        title="Delete block"
      >
        <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- Body */

function BlockBody(props: {
  block: Block;
  textClass: string;
  fontClass: string;
  update: (p: Partial<Block>) => void;
  insertAfter: (type: BlockType, partial?: Partial<Block>) => void;
  remove: () => void;
  openSlash: () => void;
  openSticker: () => void;
}) {
  const { block, textClass, fontClass, update, insertAfter, remove, openSlash, openSticker } = props;
  const ref = useRef<HTMLDivElement>(null);
  const { uploadMedia, uploading } = useMediaUpload();

  // Sync external text changes (without losing caret on every keystroke).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.innerText !== (block.text || "")) {
      el.innerText = block.text || "";
    }
  }, [block.text]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      const text = el.innerText;

      // "/" at start of an empty block opens slash menu
      if (e.key === "/" && text === "") {
        e.preventDefault();
        openSlash();
        return;
      }
      // Enter creates a new text block (Shift+Enter = soft break inside)
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        update({ text });
        // List items continue as same type, otherwise text
        const continuesAs: BlockType =
          block.type === "bullet" || block.type === "numbered" || block.type === "todo"
            ? block.type
            : "text";
        insertAfter(continuesAs);
        return;
      }
      // Backspace at empty -> delete this block
      if (e.key === "Backspace" && text === "") {
        e.preventDefault();
        remove();
        return;
      }
    },
    [block.type, insertAfter, openSlash, remove, update]
  );

  const onInput = (e: React.FormEvent<HTMLDivElement>) =>
    update({ text: (e.currentTarget as HTMLDivElement).innerText });

  const handleImageUpload = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) {
      toast.error("Image too large (max 25MB)");
      return;
    }
    const r = await uploadMedia(file);
    if (r) update({ url: r.url });
  };

  const editable = (extraClass = "", placeholder = "Start writing...") => (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onInput={onInput}
      onKeyDown={onKeyDown}
      className={`outline-none whitespace-pre-wrap break-words ${textClass} ${fontClass} ${extraClass}`}
    />
  );

  switch (block.type) {
    case "h1":
      return editable("text-3xl font-bold py-1", "Heading 1");
    case "h2":
      return editable("text-2xl font-bold py-1", "Heading 2");
    case "h3":
      return editable("text-xl font-semibold py-1", "Heading 3");
    case "quote":
      return (
        <div className="border-l-4 border-current/40 pl-4 italic">
          {editable("py-1", "Quote")}
        </div>
      );
    case "bullet":
      return (
        <div className="flex gap-2">
          <span className={`pt-0.5 ${textClass}`}>•</span>
          <div className="flex-1">{editable("", "List item")}</div>
        </div>
      );
    case "numbered":
      return (
        <div className="flex gap-2">
          <span className={`pt-0.5 ${textClass} opacity-70`}>1.</span>
          <div className="flex-1">{editable("", "List item")}</div>
        </div>
      );
    case "todo":
      return (
        <div className="flex gap-2 items-start">
          <input
            type="checkbox"
            checked={!!block.checked}
            onChange={(e) => update({ checked: e.target.checked })}
            className="mt-1.5 accent-primary"
          />
          <div className={`flex-1 ${block.checked ? "line-through opacity-60" : ""}`}>
            {editable("", "To-do")}
          </div>
        </div>
      );
    case "toggle":
      return (
        <div>
          <div className="flex gap-1 items-start">
            <button
              type="button"
              onClick={() => update({ open: !block.open })}
              className="pt-1"
            >
              {block.open ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
            <div className="flex-1">{editable("font-medium", "Toggle")}</div>
          </div>
          {block.open && (
            <div className={`pl-6 mt-1 text-sm opacity-80 ${textClass}`}>
              <em className="opacity-50">Empty toggle. Add blocks below.</em>
            </div>
          )}
        </div>
      );
    case "callout":
      return (
        <div className={`flex gap-3 p-3 rounded-xl bg-foreground/5 border border-foreground/10`}>
          <button
            type="button"
            onClick={openSticker}
            className="text-2xl leading-none shrink-0 hover:scale-110 transition-transform"
            title="Change icon"
          >
            {block.emoji || "💡"}
          </button>
          <div className="flex-1">{editable("", "Type a callout...")}</div>
        </div>
      );
    case "divider":
      return <hr className="border-current/30 my-2" />;
    case "image":
      if (!block.url) {
        return (
          <label className="flex items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-current/20 cursor-pointer hover:bg-foreground/5">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImageUpload(f);
              }}
            />
            <ImagePlus className="w-4 h-4" />
            <span className="text-sm">{uploading ? "Uploading..." : "Click to add an image"}</span>
          </label>
        );
      }
      return (
        <div className="relative group/img rounded-xl overflow-hidden">
          <img src={block.url} alt={block.caption || ""} className="w-full max-h-96 object-cover" />
          <button
            type="button"
            onClick={() => update({ url: undefined })}
            className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/60 text-background opacity-0 group-hover/img:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <input
            value={block.caption || ""}
            onChange={(e) => update({ caption: e.target.value })}
            placeholder="Add a caption"
            className={`w-full bg-transparent text-xs italic outline-none mt-1 ${textClass} opacity-70 placeholder:opacity-40`}
          />
        </div>
      );
    case "video":
      if (!block.url) {
        return (
          <label className="flex items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-current/20 cursor-pointer hover:bg-foreground/5">
            <input
              type="file"
              accept="video/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 100 * 1024 * 1024) {
                  toast.error("Video too large (max 100MB)");
                  return;
                }
                try {
                  const r = await uploadMedia(f);
                  if (r) update({ url: r.url });
                } catch (err: any) {
                  toast.error(err.message || "Upload failed");
                }
              }}
            />
            <FileVideo className="w-4 h-4" />
            <span className="text-sm">{uploading ? "Uploading..." : "Click to add a video"}</span>
          </label>
        );
      }
      return (
        <div className="relative group/vid rounded-xl overflow-hidden bg-foreground/5">
          <video src={block.url} controls className="w-full max-h-96" />
          <button
            type="button"
            onClick={() => update({ url: undefined })}
            className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/60 text-background opacity-0 group-hover/vid:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <input
            value={block.caption || ""}
            onChange={(e) => update({ caption: e.target.value })}
            placeholder="Add a caption"
            className={`w-full bg-transparent text-xs italic outline-none mt-1 px-2 ${textClass} opacity-70 placeholder:opacity-40`}
          />
        </div>
      );
    case "file":
      if (!block.url) {
        return (
          <label className="flex items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-current/20 cursor-pointer hover:bg-foreground/5">
            <input
              type="file"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 50 * 1024 * 1024) {
                  toast.error("File too large (max 50MB)");
                  return;
                }
                try {
                  const r = await uploadMedia(f, { allowAny: true });
                  if (r) update({ url: r.url, filename: r.name, mimeType: r.mimeType });
                } catch (err: any) {
                  toast.error(err.message || "Upload failed");
                }
              }}
            />
            <Paperclip className="w-4 h-4" />
            <span className="text-sm">{uploading ? "Uploading..." : "Click to attach a file"}</span>
          </label>
        );
      }
      return (
        <a
          href={block.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center gap-3 p-3 rounded-xl bg-foreground/5 border border-foreground/10 hover:bg-foreground/10 ${textClass}`}
        >
          <FileText className="w-5 h-5 shrink-0 opacity-70" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{block.filename || "File"}</p>
            <p className="text-[10px] opacity-60 truncate">{block.mimeType || "Tap to open"}</p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              update({ url: undefined, filename: undefined, mimeType: undefined });
            }}
            className="p-1 rounded-full hover:bg-foreground/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </a>
      );
    case "sticker": {
      const sizeCls =
        block.size === "sm" ? "text-3xl" : block.size === "md" ? "text-5xl" : "text-7xl";
      return (
        <button
          type="button"
          onClick={openSticker}
          className={`block ${sizeCls} hover:scale-110 transition-transform`}
          title="Change sticker"
        >
          {block.emoji || "✨"}
        </button>
      );
    }
    case "gif":
      return (
        <GifBlock
          url={block.url}
          previewUrl={block.previewUrl}
          caption={block.caption}
          textClass={textClass}
          update={update}
        />
      );
    default:
      return editable();
  }
}

function GifBlock({
  url,
  previewUrl,
  caption,
  textClass,
  update,
}: {
  url?: string;
  previewUrl?: string;
  caption?: string;
  textClass: string;
  update: (p: Partial<Block>) => void;
}) {
  const [query, setQuery] = useState("happy");
  const [results, setResults] = useState<TenorGif[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (url) return;
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      const gifs = await searchGifs(query || "happy", 12);
      if (!cancelled) {
        setResults(gifs);
        setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, url]);

  if (url) {
    return (
      <div className="relative group/gif rounded-xl overflow-hidden">
        <img src={url} alt={caption || "GIF"} className="w-full max-h-96 object-cover" />
        <button
          type="button"
          onClick={() => update({ url: undefined, previewUrl: undefined })}
          className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/60 text-background opacity-0 group-hover/gif:opacity-100"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-xl border border-dashed border-current/20 space-y-2">
      <div className="flex items-center gap-2">
        <Smile className="w-4 h-4 opacity-70" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search GIFs"
          className={`flex-1 bg-transparent outline-none text-sm ${textClass} placeholder:opacity-40`}
        />
      </div>
      {loading ? (
        <div className="grid grid-cols-3 gap-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-square rounded-lg bg-foreground/10 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {results.map((gif) => (
            <button
              key={gif.id}
              type="button"
              onClick={() => update({ url: gif.full, previewUrl: gif.preview, caption: gif.alt })}
              className="aspect-square rounded-lg overflow-hidden hover:ring-2 hover:ring-current/50"
            >
              <img src={gif.preview} alt={gif.alt} className="w-full h-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Slash menu */

function SlashMenu({
  onPick,
  onClose,
}: {
  onPick: (t: BlockType) => void;
  onClose: () => void;
}) {
  const [filter, setFilter] = useState("");
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest("[data-slash]")) onClose();
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [onClose]);

  const items = SLASH_ITEMS.filter(
    (i) =>
      i.label.toLowerCase().includes(filter.toLowerCase()) ||
      i.type.includes(filter.toLowerCase())
  );

  return (
    <div
      data-slash
      className="absolute z-30 mt-1 w-72 max-h-72 overflow-y-auto rounded-2xl bg-popover border border-border/50 shadow-glow p-2 text-popover-foreground"
    >
      <input
        autoFocus
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter blocks..."
        className="w-full px-2 py-1 mb-1 text-xs bg-muted/50 rounded-lg outline-none"
      />
      {items.map((i) => (
        <button
          key={i.type}
          type="button"
          onClick={() => onPick(i.type)}
          className="w-full flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-muted text-left"
        >
          <span className="w-7 h-7 rounded-md bg-muted flex items-center justify-center text-xs font-mono">
            {i.icon}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{i.label}</p>
            <p className="text-[10px] text-muted-foreground truncate">{i.hint}</p>
          </div>
        </button>
      ))}
      {items.length === 0 && (
        <p className="text-xs text-muted-foreground p-3 text-center">No blocks match</p>
      )}
    </div>
  );
}

export default BlockEditor;