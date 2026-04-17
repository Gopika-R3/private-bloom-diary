
-- 1. Profiles: invite_code + profile_answers
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS profile_answers JSONB DEFAULT '{}'::jsonb;

-- Function to generate a random 6-char alphanumeric code
CREATE OR REPLACE FUNCTION public.generate_invite_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INT;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- Backfill existing profiles
DO $$
DECLARE r RECORD; new_code TEXT;
BEGIN
  FOR r IN SELECT id FROM public.profiles WHERE invite_code IS NULL LOOP
    LOOP
      new_code := public.generate_invite_code();
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE invite_code = new_code);
    END LOOP;
    UPDATE public.profiles SET invite_code = new_code WHERE id = r.id;
  END LOOP;
END $$;

-- Trigger to auto-set invite code on insert
CREATE OR REPLACE FUNCTION public.set_invite_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE new_code TEXT;
BEGIN
  IF NEW.invite_code IS NULL THEN
    LOOP
      new_code := public.generate_invite_code();
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE invite_code = new_code);
    END LOOP;
    NEW.invite_code := new_code;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_invite_code ON public.profiles;
CREATE TRIGGER trg_set_invite_code
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_invite_code();

-- Allow lookup of profiles by invite_code (needed for redeem flow)
DROP POLICY IF EXISTS "Anyone authenticated can lookup by invite code" ON public.profiles;
CREATE POLICY "Anyone authenticated can lookup by invite code"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- 2. user_xp
CREATE TABLE IF NOT EXISTS public.user_xp (
  user_id UUID PRIMARY KEY,
  xp INT NOT NULL DEFAULT 0,
  gems INT NOT NULL DEFAULT 0,
  week_xp INT NOT NULL DEFAULT 0,
  league TEXT NOT NULL DEFAULT 'bronze',
  week_started_at TIMESTAMPTZ NOT NULL DEFAULT date_trunc('week', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.user_xp ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own xp" ON public.user_xp FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own xp" ON public.user_xp FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own xp" ON public.user_xp FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Mutual friends can see each other's XP (for leaderboard)
CREATE POLICY "Mutual friends view xp" ON public.user_xp
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM circles c1
    JOIN circles c2 ON c1.follower_id = c2.following_id AND c1.following_id = c2.follower_id
    WHERE c1.follower_id = auth.uid() AND c1.following_id = user_xp.user_id
      AND c1.status = 'accepted' AND c2.status = 'accepted'
  ));

-- 3. user_inventory
CREATE TABLE IF NOT EXISTS public.user_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  item_type TEXT NOT NULL, -- 'streak_freeze' | 'theme' | 'frame' | 'sticker_pack'
  item_id TEXT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, item_type, item_id)
);
ALTER TABLE public.user_inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own inventory" ON public.user_inventory FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own inventory" ON public.user_inventory FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own inventory" ON public.user_inventory FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- 4. streak_freezes log
CREATE TABLE IF NOT EXISTS public.streak_freezes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  used_for_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, used_for_date)
);
ALTER TABLE public.streak_freezes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own freezes" ON public.streak_freezes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own freezes" ON public.streak_freezes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 5. stories table
CREATE TABLE IF NOT EXISTS public.stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'image',
  caption TEXT,
  save_to_archive BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_stories_user_expires ON public.stories(user_id, expires_at DESC);
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own stories" ON public.stories
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Mutual friends view active stories" ON public.stories
  FOR SELECT TO authenticated
  USING (
    expires_at > now() AND EXISTS (
      SELECT 1 FROM circles c1
      JOIN circles c2 ON c1.follower_id = c2.following_id AND c1.following_id = c2.follower_id
      WHERE c1.follower_id = auth.uid() AND c1.following_id = stories.user_id
        AND c1.status = 'accepted' AND c2.status = 'accepted'
    )
  );

CREATE POLICY "Users insert own stories" ON public.stories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own stories" ON public.stories FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 6. Auto-award XP trigger on journal entry
CREATE OR REPLACE FUNCTION public.award_entry_xp()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_xp (user_id, xp, gems, week_xp)
  VALUES (NEW.user_id, 10, 1, 10)
  ON CONFLICT (user_id) DO UPDATE
    SET xp = user_xp.xp + 10,
        gems = user_xp.gems + 1,
        week_xp = user_xp.week_xp + 10,
        updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_award_entry_xp ON public.journal_entries;
CREATE TRIGGER trg_award_entry_xp
  AFTER INSERT ON public.journal_entries
  FOR EACH ROW EXECUTE FUNCTION public.award_entry_xp();
