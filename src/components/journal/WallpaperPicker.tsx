import { useState } from "react";
import { WALLPAPERS, WALLPAPER_GROUPS, WallpaperKind } from "@/lib/wallpapers";

interface Props {
  selectedId: string;
  onSelect: (id: string) => void;
}

const WallpaperPicker = ({ selectedId, onSelect }: Props) => {
  const [kind, setKind] = useState<WallpaperKind>("solid");
  const list = WALLPAPERS.filter((w) => w.kind === kind);

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {WALLPAPER_GROUPS.filter((g) => g.kind !== "photo").map((g) => (
          <button
            key={g.kind}
            type="button"
            onClick={() => setKind(g.kind)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              kind === g.kind
                ? "gradient-sunset text-primary-foreground shadow-soft"
                : "glass border border-border/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            {g.emoji} {g.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {list.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => onSelect(w.id)}
            className={`relative aspect-[4/5] rounded-xl overflow-hidden p-2 flex flex-col justify-between text-left transition-all border-2 ${
              selectedId === w.id ? "border-primary shadow-glow" : "border-transparent hover:scale-[1.03]"
            } ${w.surfaceClass}`}
            style={w.surfaceStyle}
          >
            {w.overlayClass && <span className={`wp-overlay ${w.overlayClass}`} />}
            <span className="text-2xl relative z-10">{w.emoji}</span>
            <span className={`text-[10px] font-medium relative z-10 ${w.textClass}`}>
              {w.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default WallpaperPicker;