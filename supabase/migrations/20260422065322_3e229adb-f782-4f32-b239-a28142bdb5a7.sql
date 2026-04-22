-- Remove the message quest trigger so messaging friends doesn't count toward streaks
DROP TRIGGER IF EXISTS trg_quest_message ON public.messages;

-- Also remove the quest_on_message function since it's no longer needed
DROP FUNCTION IF EXISTS public.quest_on_message();

-- Update the daily_quests table to remove any existing 'message_friend' quests for today and future
DELETE FROM public.daily_quests WHERE quest_key = 'message_friend' AND quest_date >= CURRENT_DATE;