
-- ============ 1. DROP SOUL AI ============
DROP TABLE IF EXISTS public.soul_chats CASCADE;

-- ============ 2. USER STREAK ============
CREATE TABLE public.user_streak (
  user_id uuid PRIMARY KEY,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_active_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_streak ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view own streak" ON public.user_streak
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert own streak" ON public.user_streak
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own streak" ON public.user_streak
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Streak update function (called by triggers on activity)
CREATE OR REPLACE FUNCTION public.update_streak_on_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cur RECORD;
  today date := CURRENT_DATE;
  yesterday date := CURRENT_DATE - 1;
  has_freeze boolean;
  new_streak integer;
BEGIN
  SELECT * INTO cur FROM public.user_streak WHERE user_id = NEW.user_id;

  IF cur IS NULL THEN
    INSERT INTO public.user_streak (user_id, current_streak, longest_streak, last_active_date)
    VALUES (NEW.user_id, 1, 1, today);
    RETURN NEW;
  END IF;

  IF cur.last_active_date = today THEN
    RETURN NEW; -- already counted today
  ELSIF cur.last_active_date = yesterday THEN
    new_streak := cur.current_streak + 1;
  ELSE
    -- check freeze for the missed day
    SELECT EXISTS(
      SELECT 1 FROM public.streak_freezes
      WHERE user_id = NEW.user_id AND used_for_date = yesterday
    ) INTO has_freeze;
    IF has_freeze AND cur.last_active_date = yesterday - 1 THEN
      new_streak := cur.current_streak + 1;
    ELSE
      new_streak := 1; -- reset
    END IF;
  END IF;

  UPDATE public.user_streak SET
    current_streak = new_streak,
    longest_streak = GREATEST(cur.longest_streak, new_streak),
    last_active_date = today,
    updated_at = now()
  WHERE user_id = NEW.user_id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_streak_journal
  AFTER INSERT ON public.journal_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_streak_on_activity();

CREATE TRIGGER trg_streak_goal
  AFTER INSERT ON public.goal_checkins
  FOR EACH ROW EXECUTE FUNCTION public.update_streak_on_activity();

-- ============ 3. DAILY QUESTS ============
CREATE TABLE public.daily_quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  quest_date date NOT NULL DEFAULT CURRENT_DATE,
  quest_key text NOT NULL,
  target integer NOT NULL DEFAULT 1,
  progress integer NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, quest_date, quest_key)
);
ALTER TABLE public.daily_quests ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_daily_quests_user_date ON public.daily_quests(user_id, quest_date);

CREATE POLICY "own quests select" ON public.daily_quests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own quests insert" ON public.daily_quests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own quests update" ON public.daily_quests
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Quest progress trigger functions
CREATE OR REPLACE FUNCTION public.bump_quest(_user_id uuid, _key text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.daily_quests
  SET progress = LEAST(target, progress + 1),
      completed = (progress + 1 >= target)
  WHERE user_id = _user_id AND quest_date = CURRENT_DATE AND quest_key = _key AND completed = false;
END;
$$;

CREATE OR REPLACE FUNCTION public.quest_on_journal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.bump_quest(NEW.user_id, 'write_entry');
  IF NEW.media_url IS NOT NULL THEN
    PERFORM public.bump_quest(NEW.user_id, 'post_photo');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.quest_on_goal_checkin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.bump_quest(NEW.user_id, 'goal_checkin');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.quest_on_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.bump_quest(NEW.sender_id, 'message_friend');
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_quest_journal AFTER INSERT ON public.journal_entries
  FOR EACH ROW EXECUTE FUNCTION public.quest_on_journal();
CREATE TRIGGER trg_quest_goal AFTER INSERT ON public.goal_checkins
  FOR EACH ROW EXECUTE FUNCTION public.quest_on_goal_checkin();
CREATE TRIGGER trg_quest_message AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.quest_on_message();

-- ============ 4. RATE LIMITS ============
CREATE TABLE public.rate_limits (
  user_id uuid NOT NULL,
  fn_name text NOT NULL,
  bucket_minute timestamptz NOT NULL,
  count integer NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, fn_name, bucket_minute)
);
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
-- No client policies — only service role writes.
CREATE POLICY "no client read" ON public.rate_limits FOR SELECT TO authenticated USING (false);

-- ============ 5. USER ROLES (privilege escalation prevention scaffold) ============
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE POLICY "view own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
-- Roles cannot be self-assigned; only service role / admins can insert/update/delete.

-- ============ 6. PREVENT PREMIUM SELF-UPDATE ============
CREATE OR REPLACE FUNCTION public.prevent_premium_self_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_premium IS DISTINCT FROM OLD.is_premium THEN
    IF NOT public.has_role(auth.uid(), 'admin') THEN
      NEW.is_premium := OLD.is_premium;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_premium_self_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_premium_self_update();

-- ============ 7. ENABLE REALTIME ON MESSAGES ============
ALTER TABLE public.messages REPLICA IDENTITY FULL;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;
