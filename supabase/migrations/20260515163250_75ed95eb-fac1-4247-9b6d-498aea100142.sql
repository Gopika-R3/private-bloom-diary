ALTER TABLE public.journal_entries
  ADD COLUMN IF NOT EXISTS blocks JSONB;