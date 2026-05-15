
-- Messages: kind + viewed tracking
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS viewed_by uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS media_type text;

-- Allow members to update viewed_by
DROP POLICY IF EXISTS "members mark viewed" ON public.messages;
CREATE POLICY "members mark viewed" ON public.messages
  FOR UPDATE USING (public.is_conversation_member(conversation_id, auth.uid()));

-- Story views
CREATE TABLE IF NOT EXISTS public.story_views (
  story_id uuid NOT NULL,
  viewer_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, viewer_id)
);

ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "viewer adds own view" ON public.story_views
  FOR INSERT WITH CHECK (auth.uid() = viewer_id);

CREATE POLICY "viewer & owner see views" ON public.story_views
  FOR SELECT USING (
    auth.uid() = viewer_id
    OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_views.story_id AND s.user_id = auth.uid())
  );

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.stories;
ALTER PUBLICATION supabase_realtime ADD TABLE public.story_views;
