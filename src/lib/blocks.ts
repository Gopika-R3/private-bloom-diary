// Notion-style block document for journal entries

export type BlockType =
  | "text"
  | "h1"
  | "h2"
  | "h3"
  | "bullet"
  | "numbered"
  | "todo"
  | "toggle"
  | "callout"
  | "quote"
  | "divider"
  | "image"
  | "video"
  | "file"
  | "sticker"
  | "gif";

export type Block = {
  id: string;
  type: BlockType;
  text?: string;
  checked?: boolean;
  open?: boolean;
  url?: string;
  previewUrl?: string;
  caption?: string;
  emoji?: string;
  size?: "sm" | "md" | "lg";
  color?: string; // for callouts
  filename?: string;
  mimeType?: string;
};

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export const newBlock = (type: BlockType, partial: Partial<Block> = {}): Block => {
  const base: Block = { id: newId(), type, text: "" };
  if (type === "todo") base.checked = false;
  if (type === "toggle") base.open = true;
  if (type === "callout") base.emoji = "💡";
  if (type === "sticker") {
    base.emoji = "✨";
    base.size = "lg";
    delete base.text;
  }
  if (
    type === "divider" ||
    type === "image" ||
    type === "video" ||
    type === "file" ||
    type === "gif"
  )
    delete base.text;
  return { ...base, ...partial };
};

export const emptyDoc = (): Block[] => [newBlock("text")];

export const blocksToPlainText = (blocks: Block[]): string =>
  blocks
    .map((b) => {
      switch (b.type) {
        case "h1":
          return `# ${b.text || ""}`;
        case "h2":
          return `## ${b.text || ""}`;
        case "h3":
          return `### ${b.text || ""}`;
        case "bullet":
          return `• ${b.text || ""}`;
        case "numbered":
          return `1. ${b.text || ""}`;
        case "todo":
          return `${b.checked ? "[x]" : "[ ]"} ${b.text || ""}`;
        case "toggle":
          return `▸ ${b.text || ""}`;
        case "callout":
          return `${b.emoji || "💡"} ${b.text || ""}`;
        case "quote":
          return `" ${b.text || ""}"`;
        case "divider":
          return `---`;
        case "image":
          return b.caption ? `[image: ${b.caption}]` : `[image]`;
        case "video":
          return b.caption ? `[video: ${b.caption}]` : `[video]`;
        case "file":
          return `[file: ${b.filename || "attachment"}]`;
        case "sticker":
          return b.emoji || "";
        case "gif":
          return `[gif]`;
        default:
          return b.text || "";
      }
    })
    .filter(Boolean)
    .join("\n");

export const SLASH_ITEMS: Array<{
  type: BlockType;
  label: string;
  hint: string;
  icon: string;
}> = [
  { type: "text", label: "Text", hint: "Just start writing", icon: "¶" },
  { type: "h1", label: "Heading 1", hint: "Big section header", icon: "H1" },
  { type: "h2", label: "Heading 2", hint: "Medium header", icon: "H2" },
  { type: "h3", label: "Heading 3", hint: "Small header", icon: "H3" },
  { type: "bullet", label: "Bulleted list", hint: "• item", icon: "•" },
  { type: "numbered", label: "Numbered list", hint: "1. item", icon: "1." },
  { type: "todo", label: "To-do", hint: "Tap to check", icon: "☐" },
  { type: "toggle", label: "Toggle", hint: "Collapsible block", icon: "▸" },
  { type: "callout", label: "Callout", hint: "Highlight a thought", icon: "💡" },
  { type: "quote", label: "Quote", hint: "Set apart a quote", icon: "❝" },
  { type: "divider", label: "Divider", hint: "Horizontal line", icon: "—" },
  { type: "image", label: "Image", hint: "Upload a photo", icon: "🖼" },
  { type: "video", label: "Video", hint: "Upload a video", icon: "🎥" },
  { type: "file", label: "File", hint: "Attach a file", icon: "📎" },
  { type: "sticker", label: "Sticker", hint: "Big emoji stamp", icon: "🌟" },
  { type: "gif", label: "GIF", hint: "Search Tenor", icon: "🎞" },
];
