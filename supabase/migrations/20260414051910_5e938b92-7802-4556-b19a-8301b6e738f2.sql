
-- Create storage bucket for media uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('media', 'media', true);

-- Storage policies for media bucket
CREATE POLICY "Media files are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'media');

CREATE POLICY "Users can upload their own media"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own media"
ON storage.objects FOR UPDATE
USING (bucket_id = 'media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own media"
ON storage.objects FOR DELETE
USING (bucket_id = 'media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Add new columns to journal_entries
ALTER TABLE public.journal_entries
ADD COLUMN title TEXT,
ADD COLUMN media_url TEXT,
ADD COLUMN media_type TEXT,
ADD COLUMN is_favorite BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN tags TEXT[];

-- Create index for favorites and tags
CREATE INDEX idx_journal_entries_favorite ON public.journal_entries (user_id, is_favorite) WHERE is_favorite = true;
CREATE INDEX idx_journal_entries_tags ON public.journal_entries USING GIN(tags);
CREATE INDEX idx_journal_entries_media ON public.journal_entries (user_id, media_type) WHERE media_url IS NOT NULL;

-- Allow mutual followers to see each other's profiles
CREATE POLICY "Mutual followers can view profiles"
ON public.profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM circles c1
    JOIN circles c2 ON c1.follower_id = c2.following_id AND c1.following_id = c2.follower_id
    WHERE c1.follower_id = auth.uid()
      AND c1.following_id = profiles.user_id
      AND c1.status = 'accepted'
      AND c2.status = 'accepted'
  )
);
