// Wallpaper registry — backgrounds for the journal editor + entry cards.
// Each wallpaper produces a "surface" via Tailwind classes + optional inline style + optional overlay.

export type WallpaperKind = "solid" | "pattern" | "photo" | "live";

export type Wallpaper = {
  id: string;
  name: string;
  emoji: string;
  kind: WallpaperKind;
  // Tailwind classes for the base surface (background / gradient).
  surfaceClass: string;
  // Optional inline background style (e.g. css patterns or photo url).
  surfaceStyle?: React.CSSProperties;
  // Class added as an absolutely-positioned overlay (animated themes use this).
  overlayClass?: string;
  // Tailwind class for body text color.
  textClass: string;
  // Tailwind class for body font.
  fontClass: string;
};

// CSS pattern helpers (data-uri / repeating gradients).
const linedNotebook =
  "repeating-linear-gradient(to bottom, transparent 0, transparent 31px, hsl(var(--border)) 31px, hsl(var(--border)) 32px)";
const dotGrid =
  "radial-gradient(hsl(var(--muted-foreground) / 0.25) 1px, transparent 1px)";
const kraft =
  "repeating-radial-gradient(circle at 10% 20%, hsl(33 35% 78%) 0, hsl(33 40% 82%) 2px, transparent 4px), repeating-radial-gradient(circle at 80% 60%, hsl(33 30% 74%) 0, hsl(33 35% 80%) 3px, transparent 6px)";
const parchment =
  "radial-gradient(ellipse at top, hsl(45 50% 92%) 0%, hsl(40 45% 86%) 60%, hsl(35 40% 80%) 100%)";
const stars =
  "radial-gradient(1px 1px at 20% 30%, white 50%, transparent), radial-gradient(1px 1px at 60% 70%, white 50%, transparent), radial-gradient(2px 2px at 80% 20%, white 50%, transparent), radial-gradient(1px 1px at 40% 80%, white 50%, transparent)";
const floral =
  "radial-gradient(circle at 25% 25%, hsl(340 70% 90%) 0, hsl(340 70% 90%) 8px, transparent 9px), radial-gradient(circle at 75% 75%, hsl(280 50% 90%) 0, hsl(280 50% 90%) 8px, transparent 9px)";

export const WALLPAPERS: Wallpaper[] = [
  // --- Solid + gradient (existing vibes) -----------------------------------
  {
    id: "kraft",
    name: "Kraft",
    emoji: "📜",
    kind: "solid",
    surfaceClass: "bg-gradient-to-br from-amber-100 to-amber-200",
    textClass: "text-paper-dark",
    fontClass: "font-serif",
  },
  {
    id: "vintage",
    name: "Vintage Linen",
    emoji: "🕰️",
    kind: "solid",
    surfaceClass: "bg-gradient-to-br from-stone-100 to-stone-200",
    textClass: "text-stone-800",
    fontClass: "font-serif italic",
  },
  {
    id: "watercolor",
    name: "Watercolor",
    emoji: "🌷",
    kind: "solid",
    surfaceClass: "bg-gradient-to-br from-rose-100 via-pink-100 to-orange-100",
    textClass: "text-rose-950",
    fontClass: "font-display",
  },
  {
    id: "starry",
    name: "Starry Night",
    emoji: "🌌",
    kind: "solid",
    surfaceClass: "bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900",
    textClass: "text-paper-light",
    fontClass: "font-display",
  },
  {
    id: "sakura",
    name: "Sakura",
    emoji: "🌸",
    kind: "solid",
    surfaceClass: "bg-gradient-to-br from-pink-100 via-rose-50 to-pink-200",
    textClass: "text-pink-950",
    fontClass: "font-display italic",
  },
  {
    id: "ocean",
    name: "Ocean",
    emoji: "🌊",
    kind: "solid",
    surfaceClass: "bg-gradient-to-br from-sky-100 via-cyan-100 to-blue-200",
    textClass: "text-sky-950",
    fontClass: "font-body",
  },
  {
    id: "forest",
    name: "Forest Mist",
    emoji: "🌲",
    kind: "solid",
    surfaceClass: "bg-gradient-to-br from-emerald-100 via-green-100 to-teal-200",
    textClass: "text-emerald-950",
    fontClass: "font-serif",
  },
  {
    id: "sunset",
    name: "Sunset",
    emoji: "🌅",
    kind: "solid",
    surfaceClass: "bg-gradient-to-br from-orange-200 via-rose-200 to-purple-200",
    textClass: "text-orange-950",
    fontClass: "font-display",
  },

  // --- Patterned papers ----------------------------------------------------
  {
    id: "lined",
    name: "Lined Notebook",
    emoji: "📓",
    kind: "pattern",
    surfaceClass: "bg-blue-50 dark:bg-slate-900",
    surfaceStyle: { backgroundImage: linedNotebook },
    textClass: "text-slate-900 dark:text-slate-100",
    fontClass: "font-serif",
  },
  {
    id: "dotgrid",
    name: "Dot Grid",
    emoji: "⋯",
    kind: "pattern",
    surfaceClass: "bg-stone-50 dark:bg-stone-900",
    surfaceStyle: { backgroundImage: dotGrid, backgroundSize: "16px 16px" },
    textClass: "text-stone-800 dark:text-stone-100",
    fontClass: "font-body",
  },
  {
    id: "kraftpaper",
    name: "Kraft Paper",
    emoji: "🪵",
    kind: "pattern",
    surfaceClass: "bg-amber-100",
    surfaceStyle: { backgroundImage: kraft, backgroundSize: "40px 40px, 60px 60px" },
    textClass: "text-amber-950",
    fontClass: "font-serif",
  },
  {
    id: "parchment",
    name: "Parchment",
    emoji: "📜",
    kind: "pattern",
    surfaceClass: "",
    surfaceStyle: { backgroundImage: parchment },
    textClass: "text-amber-950",
    fontClass: "font-serif italic",
  },
  {
    id: "starfield",
    name: "Starfield",
    emoji: "✨",
    kind: "pattern",
    surfaceClass: "bg-slate-950",
    surfaceStyle: { backgroundImage: stars, backgroundSize: "200px 200px" },
    textClass: "text-paper-light",
    fontClass: "font-display",
  },
  {
    id: "floralpaper",
    name: "Floral",
    emoji: "🌺",
    kind: "pattern",
    surfaceClass: "bg-rose-50",
    surfaceStyle: { backgroundImage: floral, backgroundSize: "80px 80px" },
    textClass: "text-rose-950",
    fontClass: "font-display italic",
  },

  // --- Animated / live -----------------------------------------------------
  {
    id: "petals",
    name: "Falling Petals",
    emoji: "🌸",
    kind: "live",
    surfaceClass: "bg-gradient-to-br from-pink-50 to-rose-100",
    overlayClass: "wp-petals",
    textClass: "text-rose-950",
    fontClass: "font-display italic",
  },
  {
    id: "stars-live",
    name: "Drifting Stars",
    emoji: "🌠",
    kind: "live",
    surfaceClass: "bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950",
    overlayClass: "wp-stars",
    textClass: "text-paper-light",
    fontClass: "font-display",
  },
  {
    id: "rain",
    name: "Soft Rain",
    emoji: "🌧",
    kind: "live",
    surfaceClass: "bg-gradient-to-br from-slate-200 to-blue-200 dark:from-slate-800 dark:to-blue-900",
    overlayClass: "wp-rain",
    textClass: "text-slate-900 dark:text-slate-100",
    fontClass: "font-serif",
  },
  {
    id: "clouds",
    name: "Drifting Clouds",
    emoji: "☁️",
    kind: "live",
    surfaceClass: "bg-gradient-to-b from-sky-200 to-sky-100",
    overlayClass: "wp-clouds",
    textClass: "text-sky-950",
    fontClass: "font-body",
  },
];

export const WALLPAPER_GROUPS: Array<{ kind: WallpaperKind; label: string; emoji: string }> = [
  { kind: "solid", label: "Solid & Gradient", emoji: "🎨" },
  { kind: "pattern", label: "Patterned Papers", emoji: "📐" },
  { kind: "live", label: "Animated", emoji: "✨" },
  { kind: "photo", label: "Photos", emoji: "🌄" },
];

export const getWallpaper = (id?: string | null): Wallpaper =>
  WALLPAPERS.find((w) => w.id === id) || WALLPAPERS[0];
