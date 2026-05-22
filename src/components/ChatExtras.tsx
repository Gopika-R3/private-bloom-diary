import { useEffect, useState } from "react";
import { Smile, Image as ImageIcon, Sparkles, Palette, X, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { EMOJI_GROUPS, STICKER_PACKS, CHAT_THEMES, searchGifs, TenorGif } from "@/lib/chatExtras";

type Tab = "emoji" | "gif" | "sticker" | "theme";

interface Props {
  open: boolean;
  onClose: () => void;
  onPickEmoji: (e: string) => void;
  onPickGif: (url: string) => void;
  onPickSticker: (emoji: string) => void;
  onPickTheme: (id: string) => void;
  currentTheme: string;
  initialTab?: Tab;
}

const ChatExtras = ({
  open,
  onClose,
  onPickEmoji,
  onPickGif,
  onPickSticker,
  onPickTheme,
  currentTheme,
  initialTab = "emoji",
}: Props) => {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [gifQuery, setGifQuery] = useState("");
  const [gifs, setGifs] = useState<TenorGif[]>([]);
  const [loadingGifs, setLoadingGifs] = useState(false);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || tab !== "gif") return;
    let cancel = false;
    setLoadingGifs(true);
    const t = setTimeout(async () => {
      const r = await searchGifs(gifQuery || "happy");
      if (!cancel) {
        setGifs(r);
        setLoadingGifs(false);
      }
    }, 250);
    return () => {
      cancel = true;
      clearTimeout(t);
    };
  }, [open, tab, gifQuery]);

  if (!open) return null;

  return (
    <div className="border-t border-border/40 bg-card/95 backdrop-blur-xl animate-fade-in-up">
      <div className="flex items-center gap-1 px-3 pt-2.5">
        <TabBtn active={tab === "emoji"} onClick={() => setTab("emoji")} icon={<Smile className="w-3.5 h-3.5" />} label="Emoji" />
        <TabBtn active={tab === "gif"} onClick={() => setTab("gif")} icon={<ImageIcon className="w-3.5 h-3.5" />} label="GIF" />
        <TabBtn active={tab === "sticker"} onClick={() => setTab("sticker")} icon={<Sparkles className="w-3.5 h-3.5" />} label="Stickers" />
        <TabBtn active={tab === "theme"} onClick={() => setTab("theme")} icon={<Palette className="w-3.5 h-3.5" />} label="Theme" />
        <div className="flex-1" />
        <button onClick={onClose} className="p-1.5 rounded-full hover:bg-muted/60">
          <X className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="max-h-72 overflow-y-auto p-3">
        {tab === "emoji" && (
          <div className="space-y-3">
            {EMOJI_GROUPS.map((g) => (
              <div key={g.label}>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">{g.label}</p>
                <div className="grid grid-cols-8 gap-1">
                  {g.emojis.map((e) => (
                    <button
                      key={e}
                      onClick={() => onPickEmoji(e)}
                      className="aspect-square text-xl rounded-lg hover:bg-muted/60 active:scale-90 transition-all"
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "gif" && (
          <div className="space-y-2">
            <input
              value={gifQuery}
              onChange={(e) => setGifQuery(e.target.value)}
              placeholder="Search GIFs…"
              className="w-full bg-muted/40 border border-border/50 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary/50"
            />
            {loadingGifs ? (
              <div className="grid grid-cols-3 gap-2">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="aspect-square rounded-xl bg-muted/40 animate-pulse" />
                ))}
              </div>
            ) : gifs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No GIFs found</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {gifs.map((g) => (
                  <GifThumb key={g.id} gif={g} onPick={() => onPickGif(g.full)} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "sticker" && (
          <div className="space-y-4">
            {STICKER_PACKS.map((pack) => (
              <div key={pack.id}>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">{pack.name}</p>
                <div className="grid grid-cols-3 gap-2">
                  {pack.stickers.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => onPickSticker(s.emoji)}
                      className={`aspect-square rounded-2xl bg-gradient-to-br ${s.bg} flex items-center justify-center text-4xl hover:scale-105 active:scale-95 transition-all shadow-soft`}
                      title={s.label}
                    >
                      {s.emoji}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "theme" && (
          <div className="grid grid-cols-2 gap-2">
            {CHAT_THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => onPickTheme(t.id)}
                className={`relative h-24 rounded-2xl overflow-hidden border-2 transition-all ${
                  currentTheme === t.id ? "border-primary" : "border-transparent hover:border-border"
                } ${t.bgClass}`}
              >
                <span className="absolute bottom-2 left-2 text-xs font-medium text-foreground bg-white/80 px-2 py-0.5 rounded-full">
                  {t.name}
                </span>
                {currentTheme === t.id && (
                  <span className="absolute top-2 right-2 text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                    Active
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const TabBtn = ({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
      active ? "gradient-sunset text-primary-foreground shadow-soft" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
    }`}
  >
    {icon}
    {label}
  </button>
);

const GifThumb = ({ gif, onPick }: { gif: TenorGif; onPick: () => void }) => {
  const [errored, setErrored] = useState(false);
  const [attempt, setAttempt] = useState(0);

  if (errored) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setErrored(false);
          setAttempt((a) => a + 1);
        }}
        className="aspect-square rounded-xl bg-muted/60 flex flex-col items-center justify-center gap-1 text-[10px] text-muted-foreground hover:bg-muted"
      >
        <RefreshCw className="w-4 h-4" />
        Retry
      </button>
    );
  }

  return (
    <button
      onClick={onPick}
      className="aspect-square rounded-xl overflow-hidden hover:ring-2 hover:ring-primary/50 transition-all"
    >
      <img
        key={attempt}
        src={gif.preview}
        alt={gif.alt}
        className="w-full h-full object-cover"
        loading="lazy"
        onError={() => {
          setErrored(true);
          toast.error("Couldn't load GIF", { description: "Tap retry to try again." });
        }}
      />
    </button>
  );
};

export default ChatExtras;