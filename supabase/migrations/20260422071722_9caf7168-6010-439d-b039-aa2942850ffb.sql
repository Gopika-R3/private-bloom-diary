-- 1. Journal folders
CREATE TABLE public.journal_folders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  emoji TEXT DEFAULT '📁',
  template_key TEXT,
  is_auto BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_journal_folders_user ON public.journal_folders(user_id);
CREATE UNIQUE INDEX uq_journal_folders_user_template ON public.journal_folders(user_id, template_key) WHERE template_key IS NOT NULL;

ALTER TABLE public.journal_folders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own folders all" ON public.journal_folders
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER trg_folders_updated
  BEFORE UPDATE ON public.journal_folders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. folder_id on journal_entries
ALTER TABLE public.journal_entries ADD COLUMN folder_id UUID REFERENCES public.journal_folders(id) ON DELETE SET NULL;
CREATE INDEX idx_entries_folder ON public.journal_entries(folder_id);

-- 3. Conversation theme
ALTER TABLE public.conversations ADD COLUMN theme TEXT NOT NULL DEFAULT 'watercolor';

-- 4. Presence
CREATE TABLE public.user_presence (
  user_id UUID NOT NULL PRIMARY KEY,
  is_online BOOLEAN NOT NULL DEFAULT false,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_presence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view own presence" ON public.user_presence
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "mutual friends view presence" ON public.user_presence
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.circles c1
      JOIN public.circles c2 ON c1.follower_id = c2.following_id AND c1.following_id = c2.follower_id
      WHERE c1.follower_id = auth.uid()
        AND c1.following_id = user_presence.user_id
        AND c1.status = 'accepted'
        AND c2.status = 'accepted'
    )
  );

CREATE POLICY "upsert own presence insert" ON public.user_presence
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "upsert own presence update" ON public.user_presence
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 5. Realtime for presence + messages + conversations
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_presence;

-- 6. Helper to set presence (idempotent)
CREATE OR REPLACE FUNCTION public.set_presence(_online BOOLEAN)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_presence (user_id, is_online, last_seen_at, updated_at)
  VALUES (auth.uid(), _online, now(), now())
  ON CONFLICT (user_id) DO UPDATE
    SET is_online = EXCLUDED.is_online,
        last_seen_at = now(),
        updated_at = now();
END;
$$;