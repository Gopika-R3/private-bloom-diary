
ALTER TABLE public.journal_entries ADD COLUMN IF NOT EXISTS unlock_at timestamptz DEFAULT NULL;
ALTER TABLE public.journal_entries ADD COLUMN IF NOT EXISTS ai_response text DEFAULT NULL;

CREATE TABLE IF NOT EXISTS public.daily_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  prompt_text text NOT NULL,
  answered boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  date date DEFAULT CURRENT_DATE
);

ALTER TABLE public.daily_prompts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own prompts" ON public.daily_prompts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own prompts" ON public.daily_prompts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own prompts" ON public.daily_prompts
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.user_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  reward_type text NOT NULL,
  reward_id text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.user_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own rewards" ON public.user_rewards
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own rewards" ON public.user_rewards
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
