## Scope (this round)

Building the two big pieces you picked, plus multi-account. The other items (Self Care fix, Goal modal bug, stickers in chat, "Share About Me", removing Spotify/YouTube widget) will come in the next round so this one stays shippable.

---

## 1. Letters → auto-folders by template

When a user writes with a template (Gratitude, Dream, Letter to Self, Reflection, Travel, Goal Vision, Lesson Learned, Free Write) and saves, the entry lands in a folder dedicated to that template. Folders auto-create the first time a template is used.

- Wire `ensureTemplateFolder()` into the save flow in `JournalComposer.tsx` so every save sets `folder_id` based on the chosen template.
- Folders sidebar/tabs in `JournalView.tsx`: show all 8 template folders + any custom folders. Click a folder → filter entries.
- Each template gets its own emoji + color accent (matches the template card).
- Custom folders still creatable manually.

## 2. Notion-style block editor

Replaces the plain textarea in `JournalComposer.tsx`. Storage: keep `content` as plain-text fallback, add a `blocks` JSONB column on `journal_entries` for the structured doc. Old entries keep working.

Block types in v1:
- Text, H1, H2, H3
- Bullet list, numbered list, checkbox (todo)
- Toggle (collapsible)
- Callout, divider, quote
- Image (inline, add/delete/replace from Cloud storage)
- Sticker / emoji block
- GIF block (Tenor or Giphy — needs API key, see below)

Interactions:
- `/` slash menu inserts any block at the cursor
- Drag-handle on each block to reorder (dnd-kit)
- Each block has a hover toolbar: turn-into, duplicate, delete
- Keyboard: Enter splits, Backspace at empty merges

Built as small, focused components: `BlockEditor.tsx`, `Block.tsx`, `SlashMenu.tsx`, `BlockToolbar.tsx`, plus per-type renderers.

## 3. Wallpaper themes

A picker in the journal composer with four families:

- **Solid + gradient** — keep current 8 themes
- **Patterned papers** — kraft, lined notebook, dotted grid, parchment, floral, stars (CSS/SVG, no image needed)
- **Aesthetic photo wallpapers** — generate 8 backgrounds: cafe window, beach sunset, forest mist, rainy window, fairy lights, cherry blossoms, mountain dawn, cozy bedroom
- **Animated/live** — CSS-animated overlays: floating petals, drifting stars, soft rain, slow clouds (pure CSS keyframes, no perf hit)

Theme stored per-entry in `tags` (already supported via `theme:` tag). New themes added to `JOURNAL_THEMES` registry.

## 4. Multi-account switcher

Instagram/Threads-style. Each account is a real Lovable Cloud account; switching swaps the active session.

- New `AccountSwitcher.tsx` component in profile header.
- New hook `useAccounts.ts` stores a list of `{userId, email, displayName, avatar, refreshToken}` in `localStorage` under `soulspace-accounts`.
- "Add account" → sign-in flow that, on success, captures the new session and adds it to the list without dropping the current one. The session being used is the one currently set on the Supabase client.
- "Switch" → calls `supabase.auth.setSession({ access_token, refresh_token })` with the stored refresh token, then refreshes queries.
- "Sign out from this account" only removes the current entry from the list and switches to the next.
- All tokens are httpOnly-equivalent only at the cookie level (Supabase JS uses localStorage by design); we store refresh tokens in the same place Supabase already does, so no new attack surface beyond what's already there.

## 5. Backend / security

- New migration: `journal_entries.blocks JSONB` column (nullable, defaults to null).
- Storage bucket `media` already exists and is public; image-block uploads go there scoped to `userId/journal/<entryId>/...`.
- RLS unchanged — block content is part of the entry row, already owner-scoped.
- Tenor API key needed for GIFs (free, no card). I'll request it via `add_secret` and use it from a thin edge function `tenor-search` so the key never ships to the client. Rate-limited per user.

## Technical details

```text
src/
  components/
    journal/
      BlockEditor.tsx        // top-level editable doc
      Block.tsx              // one block (switch by type)
      SlashMenu.tsx          // floating insert menu on "/"
      BlockToolbar.tsx       // hover/drag controls
      blocks/
        TextBlock.tsx
        HeadingBlock.tsx
        ListBlock.tsx
        TodoBlock.tsx
        ToggleBlock.tsx
        CalloutBlock.tsx
        DividerBlock.tsx
        QuoteBlock.tsx
        ImageBlock.tsx
        StickerBlock.tsx
        GifBlock.tsx
      WallpaperPicker.tsx
    AccountSwitcher.tsx
  hooks/
    useAccounts.ts
    useBlockEditor.ts
  lib/
    blocks.ts                // types, helpers, serialize/deserialize
    wallpapers.ts            // wallpaper registry (id, name, kind, asset/css)
  assets/wallpapers/         // 8 generated photo backgrounds (jpg)
supabase/
  functions/tenor-search/    // proxy for GIF search
  migrations/<ts>_journal_blocks.sql
```

Data model for a block:
```ts
type Block =
  | { id: string; type: "text" | "h1" | "h2" | "h3" | "quote" | "callout"; text: string }
  | { id: string; type: "bullet" | "numbered"; text: string }
  | { id: string; type: "todo"; text: string; checked: boolean }
  | { id: string; type: "toggle"; text: string; children: Block[] }
  | { id: string; type: "divider" }
  | { id: string; type: "image"; url: string; caption?: string }
  | { id: string; type: "sticker"; emoji: string; size: "sm" | "md" | "lg" }
  | { id: string; type: "gif"; url: string; previewUrl: string };
```

Saving: serialize blocks → JSONB; also derive a plain-text representation from blocks → `content` so search and old views still work.

## Out of scope this round (next round)
- Stickers/emojis/GIFs in chat (only in journal this round)
- Self Care fix
- Goal check-in modal bug fix
- "Share About Me" to a friend
- Removing the Spotify/YouTube playlist widget

Confirm and I'll start with the migration + Tenor secret request, then build the editor.
