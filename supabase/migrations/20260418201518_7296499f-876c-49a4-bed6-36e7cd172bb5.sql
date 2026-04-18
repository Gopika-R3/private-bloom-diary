
-- 1. Premium flag on profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_premium boolean NOT NULL DEFAULT false;

-- 2. Soul AI chat messages
CREATE TABLE public.soul_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant','system')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_soul_chats_user_created ON public.soul_chats(user_id, created_at);
ALTER TABLE public.soul_chats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own soul chats select" ON public.soul_chats FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own soul chats insert" ON public.soul_chats FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own soul chats delete" ON public.soul_chats FOR DELETE USING (auth.uid() = user_id);

-- 3. Goals
CREATE TABLE public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  why text,
  target_date date,
  frequency text NOT NULL DEFAULT 'daily',
  current_streak int NOT NULL DEFAULT 0,
  longest_streak int NOT NULL DEFAULT 0,
  last_checkin_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed','archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_goals_user ON public.goals(user_id);
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own goals all" ON public.goals FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_goals_updated_at
BEFORE UPDATE ON public.goals
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. Goal check-ins
CREATE TABLE public.goal_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text,
  media_url text,
  mood text,
  ai_reflection text,
  xp_awarded int NOT NULL DEFAULT 0,
  milestone text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_goal_checkins_goal ON public.goal_checkins(goal_id, created_at DESC);
ALTER TABLE public.goal_checkins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own checkins all" ON public.goal_checkins FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 5. Conversations + members + messages
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_group boolean NOT NULL DEFAULT false,
  name text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.conversation_members (
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);
CREATE INDEX idx_conv_members_user ON public.conversation_members(user_id);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  content text,
  media_url text,
  reply_to_story_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_messages_conv_created ON public.messages(conversation_id, created_at);

-- Security definer helper to avoid recursive RLS
CREATE OR REPLACE FUNCTION public.is_conversation_member(_conv_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_members
    WHERE conversation_id = _conv_id AND user_id = _user_id
  );
$$;

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Conversations: members can view; creator can insert; members can update (e.g., name)
CREATE POLICY "members view conversations" ON public.conversations
  FOR SELECT USING (public.is_conversation_member(id, auth.uid()));
CREATE POLICY "users create conversations" ON public.conversations
  FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "members update conversations" ON public.conversations
  FOR UPDATE USING (public.is_conversation_member(id, auth.uid()));

-- Conversation members
CREATE POLICY "view members of own convs" ON public.conversation_members
  FOR SELECT USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "add self or by creator" ON public.conversation_members
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND c.created_by = auth.uid())
  );
CREATE POLICY "leave conversation" ON public.conversation_members
  FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "update own membership" ON public.conversation_members
  FOR UPDATE USING (auth.uid() = user_id);

-- Messages
CREATE POLICY "members view messages" ON public.messages
  FOR SELECT USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "members send messages" ON public.messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "sender deletes own message" ON public.messages
  FOR DELETE USING (auth.uid() = sender_id);

-- 6. Story likes
CREATE TABLE public.story_likes (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, user_id)
);
ALTER TABLE public.story_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "liker views own likes" ON public.story_likes
  FOR SELECT USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid()));
CREATE POLICY "users add own like" ON public.story_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users remove own like" ON public.story_likes
  FOR DELETE USING (auth.uid() = user_id);

-- 7. Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.story_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.soul_chats;
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.conversations REPLICA IDENTITY FULL;
ALTER TABLE public.conversation_members REPLICA IDENTITY FULL;
ALTER TABLE public.story_likes REPLICA IDENTITY FULL;
ALTER TABLE public.soul_chats REPLICA IDENTITY FULL;
