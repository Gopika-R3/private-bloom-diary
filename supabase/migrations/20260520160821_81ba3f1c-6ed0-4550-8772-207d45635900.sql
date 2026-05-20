
-- 1) Attach messages_guard_update trigger (function existed but wasn't attached)
DROP TRIGGER IF EXISTS messages_guard_update_trg ON public.messages;
CREATE TRIGGER messages_guard_update_trg
  BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.messages_guard_update();

-- 2) Revoke EXECUTE from anon/public on SECURITY DEFINER functions.
-- Keep authenticated execute on those intended as client RPCs.
DO $$
DECLARE
  fn text;
  client_rpcs text[] := ARRAY[
    'seed_daily_quests()',
    'claim_daily_quest(uuid)',
    'claim_streak_chest(integer)',
    'find_profile_by_invite(text)',
    'set_presence(boolean)',
    'has_role(uuid,app_role)'
  ];
  internal_fns text[] := ARRAY[
    'is_conversation_member(uuid,uuid)',
    'set_invite_code()',
    'award_entry_xp()',
    'handle_new_user()',
    'quest_on_goal_checkin()',
    'bump_quest(uuid,text)',
    'prevent_premium_self_update()',
    'quest_on_journal()',
    'update_streak_on_activity()',
    'messages_guard_update()',
    'generate_invite_code()',
    'update_updated_at_column()'
  ];
BEGIN
  FOREACH fn IN ARRAY client_rpcs LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', fn);
  END LOOP;
  FOREACH fn IN ARRAY internal_fns LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', fn);
  END LOOP;
END $$;
