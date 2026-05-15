
-- ============ Lock down gamification tables ============
-- All XP/streak/inventory/quest mutations must go through SECURITY DEFINER RPCs.

-- user_xp: revoke client write
DROP POLICY IF EXISTS "Users insert own xp" ON public.user_xp;
DROP POLICY IF EXISTS "Users update own xp" ON public.user_xp;

-- user_streak: revoke client write (trigger update_streak_on_activity is SECURITY DEFINER)
DROP POLICY IF EXISTS "insert own streak" ON public.user_streak;
DROP POLICY IF EXISTS "update own streak" ON public.user_streak;

-- user_inventory: revoke client write
DROP POLICY IF EXISTS "Users insert own inventory" ON public.user_inventory;
DROP POLICY IF EXISTS "Users update own inventory" ON public.user_inventory;

-- user_rewards: revoke client write
DROP POLICY IF EXISTS "Users can insert own rewards" ON public.user_rewards;

-- daily_quests: revoke client write (server-side seeding/claim only)
DROP POLICY IF EXISTS "own quests insert" ON public.daily_quests;
DROP POLICY IF EXISTS "own quests update" ON public.daily_quests;

-- ============ Seed/claim RPCs ============

-- Seed today's 3 deterministic quests (idempotent)
CREATE OR REPLACE FUNCTION public.seed_daily_quests()
RETURNS SETOF public.daily_quests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  today date := CURRENT_DATE;
  seed_int bigint;
  catalog text[] := ARRAY['write_entry','post_photo','goal_checkin'];
  targets int[]   := ARRAY[1,1,1];
  pool_idx int[];
  pick int;
  i int;
  existing_count int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;

  SELECT count(*) INTO existing_count FROM public.daily_quests
  WHERE user_id = uid AND quest_date = today;

  IF existing_count = 0 THEN
    -- deterministic shuffle by hashing user+date
    seed_int := abs(hashtext(uid::text || today::text));
    pool_idx := ARRAY[1,2,3];
    FOR i IN 1..least(3, array_length(pool_idx,1)) LOOP
      pick := ((seed_int + (i-1)*7) % array_length(pool_idx,1)) + 1;
      INSERT INTO public.daily_quests (user_id, quest_date, quest_key, target)
      VALUES (uid, today, catalog[pool_idx[pick]], targets[pool_idx[pick]]);
      pool_idx := pool_idx[1:pick-1] || pool_idx[pick+1:array_length(pool_idx,1)];
    END LOOP;
  END IF;

  RETURN QUERY SELECT * FROM public.daily_quests
  WHERE user_id = uid AND quest_date = today;
END;
$$;
REVOKE ALL ON FUNCTION public.seed_daily_quests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seed_daily_quests() TO authenticated;

-- Server-side quest catalog rewards (must match src/lib/rewards.ts QUEST_CATALOG)
CREATE OR REPLACE FUNCTION public.claim_daily_quest(_quest_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  q RECORD;
  award_xp int := 0;
  award_gems int := 0;
  bonus_xp int := 0;
  bonus_gems int := 0;
  remaining int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;

  SELECT * INTO q FROM public.daily_quests
   WHERE id = _quest_id AND user_id = uid
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'quest not found'; END IF;
  IF NOT q.completed THEN RAISE EXCEPTION 'quest not completed'; END IF;
  IF q.claimed THEN RAISE EXCEPTION 'already claimed'; END IF;

  award_xp := CASE q.quest_key
    WHEN 'write_entry'  THEN 15
    WHEN 'post_photo'   THEN 10
    WHEN 'goal_checkin' THEN 15
    ELSE 0 END;
  award_gems := CASE q.quest_key
    WHEN 'write_entry'  THEN 2
    WHEN 'post_photo'   THEN 1
    WHEN 'goal_checkin' THEN 2
    ELSE 0 END;

  UPDATE public.daily_quests SET claimed = true WHERE id = _quest_id;

  -- All-three bonus
  SELECT count(*) INTO remaining FROM public.daily_quests
   WHERE user_id = uid AND quest_date = q.quest_date AND claimed = false;
  IF remaining = 0 THEN
    bonus_xp := 25; bonus_gems := 5;
  END IF;

  INSERT INTO public.user_xp (user_id, xp, gems, week_xp)
  VALUES (uid, award_xp + bonus_xp, award_gems + bonus_gems, award_xp + bonus_xp)
  ON CONFLICT (user_id) DO UPDATE
    SET xp = user_xp.xp + EXCLUDED.xp,
        gems = user_xp.gems + EXCLUDED.gems,
        week_xp = user_xp.week_xp + EXCLUDED.week_xp,
        updated_at = now();

  RETURN jsonb_build_object('xp', award_xp, 'gems', award_gems, 'bonus_xp', bonus_xp, 'bonus_gems', bonus_gems);
END;
$$;
REVOKE ALL ON FUNCTION public.claim_daily_quest(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_daily_quest(uuid) TO authenticated;

-- Server-validated streak-chest claim
CREATE OR REPLACE FUNCTION public.claim_streak_chest(_chest_day int)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  cs int;
  it_type text;
  it_id text;
  qty int := 1;
  already int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;

  -- Map chest day -> item (mirrors STREAK_CHESTS in src/lib/rewards.ts)
  SELECT t.it_type, t.it_id, t.qty INTO it_type, it_id, qty FROM (VALUES
    (1,   'badge',         'first_step',     1),
    (2,   'badge',         'coming_back',    1),
    (3,   'streak_freeze', 'freeze_v1',      1),
    (5,   'theme',         'forest',         1),
    (7,   'theme',         'sakura',         1),
    (10,  'frame',         'lotus',          1),
    (14,  'frame',         'butterfly',      1),
    (21,  'badge',         'sunflower',      1),
    (30,  'theme',         'midnight',       1),
    (50,  'sticker_pack',  'magical',        1),
    (60,  'streak_freeze', 'freeze_v2',      2),
    (75,  'theme',         'autumn',         1),
    (100, 'badge',         'centurion',      1),
    (150, 'frame',         'phoenix',        1),
    (200, 'theme',         'aurora',         1),
    (250, 'sticker_pack',  'galaxy',         1),
    (365, 'badge',         'streak_society', 1)
  ) AS t(day, it_type, it_id, qty)
  WHERE t.day = _chest_day;
  IF it_type IS NULL THEN RAISE EXCEPTION 'unknown chest'; END IF;

  SELECT current_streak INTO cs FROM public.user_streak WHERE user_id = uid;
  IF coalesce(cs,0) < _chest_day THEN RAISE EXCEPTION 'streak too low'; END IF;

  -- Idempotent grant
  SELECT id INTO already FROM public.user_inventory
    WHERE user_id = uid AND item_type = it_type AND item_id = it_id LIMIT 1;
  IF already IS NULL THEN
    INSERT INTO public.user_inventory (user_id, item_type, item_id, quantity)
    VALUES (uid, it_type, it_id, qty);
  ELSE
    UPDATE public.user_inventory SET quantity = quantity + qty WHERE id = already;
  END IF;

  RETURN jsonb_build_object('item_type', it_type, 'item_id', it_id, 'quantity', qty);
END;
$$;
REVOKE ALL ON FUNCTION public.claim_streak_chest(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_streak_chest(int) TO authenticated;

-- ============ messages: restrict UPDATE to viewed_by-only ============
CREATE OR REPLACE FUNCTION public.messages_guard_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only viewed_by may change. Sender may also edit own message content (optional).
  IF NEW.sender_id <> OLD.sender_id
     OR NEW.conversation_id <> OLD.conversation_id
     OR NEW.created_at <> OLD.created_at
     OR NEW.kind <> OLD.kind
     OR coalesce(NEW.media_url,'') <> coalesce(OLD.media_url,'')
     OR coalesce(NEW.media_type,'') <> coalesce(OLD.media_type,'')
     OR coalesce(NEW.reply_to_story_id::text,'') <> coalesce(OLD.reply_to_story_id::text,'') THEN
    RAISE EXCEPTION 'messages: only viewed_by may be updated';
  END IF;
  -- Allow sender to edit their own content; non-senders cannot
  IF coalesce(NEW.content,'') <> coalesce(OLD.content,'') AND auth.uid() <> OLD.sender_id THEN
    RAISE EXCEPTION 'only sender may edit message content';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS messages_guard_update ON public.messages;
CREATE TRIGGER messages_guard_update
  BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.messages_guard_update();

-- ============ conversations: restrict updates to creator ============
DROP POLICY IF EXISTS "members update conversations" ON public.conversations;
CREATE POLICY "creator updates conversation"
  ON public.conversations FOR UPDATE
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);
