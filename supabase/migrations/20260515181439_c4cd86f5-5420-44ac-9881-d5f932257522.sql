ALTER TABLE public.journal_entries
ADD COLUMN IF NOT EXISTS media_items jsonb;

COMMENT ON COLUMN public.journal_entries.media_items IS
  'Optional array of {url, type, name, mimeType} for multi-media posts. media_url/media_type retained for backward compatibility (mirror the first item).';
