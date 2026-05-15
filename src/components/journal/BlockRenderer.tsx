import { Block } from "@/lib/blocks";

interface Props {
  blocks: Block[];
  textClass?: string;
  fontClass?: string;
  compact?: boolean;
}

const BlockRenderer = ({ blocks, textClass = "", fontClass = "", compact = false }: Props) => {
  return (
    <div className={`space-y-1 ${textClass} ${fontClass}`}>
      {blocks.map((b) => {
        switch (b.type) {
          case "h1":
            return (
              <h1 key={b.id} className="text-xl font-bold">
                {b.text}
              </h1>
            );
          case "h2":
            return (
              <h2 key={b.id} className="text-lg font-bold">
                {b.text}
              </h2>
            );
          case "h3":
            return (
              <h3 key={b.id} className="text-base font-semibold">
                {b.text}
              </h3>
            );
          case "quote":
            return (
              <blockquote
                key={b.id}
                className="border-l-4 border-current/40 pl-3 italic text-sm"
              >
                {b.text}
              </blockquote>
            );
          case "bullet":
            return (
              <div key={b.id} className="flex gap-2 text-sm">
                <span>•</span>
                <span>{b.text}</span>
              </div>
            );
          case "numbered":
            return (
              <div key={b.id} className="flex gap-2 text-sm">
                <span className="opacity-70">1.</span>
                <span>{b.text}</span>
              </div>
            );
          case "todo":
            return (
              <div key={b.id} className="flex gap-2 text-sm items-start">
                <span>{b.checked ? "☑" : "☐"}</span>
                <span className={b.checked ? "line-through opacity-60" : ""}>{b.text}</span>
              </div>
            );
          case "toggle":
            return (
              <div key={b.id} className="text-sm">
                <span className="opacity-70">▸</span> <span>{b.text}</span>
              </div>
            );
          case "callout":
            return (
              <div
                key={b.id}
                className="flex gap-2 p-2 rounded-lg bg-foreground/5 border border-foreground/10 text-sm"
              >
                <span>{b.emoji || "💡"}</span>
                <span>{b.text}</span>
              </div>
            );
          case "divider":
            return <hr key={b.id} className="border-current/30 my-1" />;
          case "image":
            return b.url ? (
              <img
                key={b.id}
                src={b.url}
                alt={b.caption || ""}
                className={`rounded-lg w-full ${compact ? "max-h-40" : "max-h-60"} object-cover`}
              />
            ) : null;
          case "video":
            return b.url ? (
              <video
                key={b.id}
                src={b.url}
                controls
                className={`rounded-lg w-full ${compact ? "max-h-40" : "max-h-60"}`}
              />
            ) : null;
          case "file":
            return b.url ? (
              <a
                key={b.id}
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-2 rounded-lg bg-foreground/5 border border-foreground/10 text-xs"
              >
                📎 <span className="truncate">{b.filename || "Attachment"}</span>
              </a>
            ) : null;
          case "sticker":
            return (
              <div key={b.id} className="text-4xl leading-none">
                {b.emoji}
              </div>
            );
          case "gif":
            return b.url ? (
              <img key={b.id} src={b.url} className="rounded-lg max-h-40" alt="gif" />
            ) : null;
          default:
            return (
              <p key={b.id} className="text-sm whitespace-pre-wrap">
                {b.text}
              </p>
            );
        }
      })}
    </div>
  );
};

export default BlockRenderer;