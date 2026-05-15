export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      circles: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
          status: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
          status?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
          status?: string
        }
        Relationships: []
      }
      conversation_members: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string
          user_id: string
        }
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          is_group: boolean
          name: string | null
          theme: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          is_group?: boolean
          name?: string | null
          theme?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          is_group?: boolean
          name?: string | null
          theme?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_prompts: {
        Row: {
          answered: boolean | null
          created_at: string | null
          date: string | null
          id: string
          prompt_text: string
          user_id: string
        }
        Insert: {
          answered?: boolean | null
          created_at?: string | null
          date?: string | null
          id?: string
          prompt_text: string
          user_id: string
        }
        Update: {
          answered?: boolean | null
          created_at?: string | null
          date?: string | null
          id?: string
          prompt_text?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_quests: {
        Row: {
          claimed: boolean
          completed: boolean
          created_at: string
          id: string
          progress: number
          quest_date: string
          quest_key: string
          target: number
          user_id: string
        }
        Insert: {
          claimed?: boolean
          completed?: boolean
          created_at?: string
          id?: string
          progress?: number
          quest_date?: string
          quest_key: string
          target?: number
          user_id: string
        }
        Update: {
          claimed?: boolean
          completed?: boolean
          created_at?: string
          id?: string
          progress?: number
          quest_date?: string
          quest_key?: string
          target?: number
          user_id?: string
        }
        Relationships: []
      }
      goal_checkins: {
        Row: {
          ai_reflection: string | null
          content: string | null
          created_at: string
          goal_id: string
          id: string
          media_url: string | null
          milestone: string | null
          mood: string | null
          user_id: string
          xp_awarded: number
        }
        Insert: {
          ai_reflection?: string | null
          content?: string | null
          created_at?: string
          goal_id: string
          id?: string
          media_url?: string | null
          milestone?: string | null
          mood?: string | null
          user_id: string
          xp_awarded?: number
        }
        Update: {
          ai_reflection?: string | null
          content?: string | null
          created_at?: string
          goal_id?: string
          id?: string
          media_url?: string | null
          milestone?: string | null
          mood?: string | null
          user_id?: string
          xp_awarded?: number
        }
        Relationships: [
          {
            foreignKeyName: "goal_checkins_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          current_streak: number
          frequency: string
          id: string
          last_checkin_date: string | null
          longest_streak: number
          status: string
          target_date: string | null
          title: string
          updated_at: string
          user_id: string
          why: string | null
        }
        Insert: {
          created_at?: string
          current_streak?: number
          frequency?: string
          id?: string
          last_checkin_date?: string | null
          longest_streak?: number
          status?: string
          target_date?: string | null
          title: string
          updated_at?: string
          user_id: string
          why?: string | null
        }
        Update: {
          created_at?: string
          current_streak?: number
          frequency?: string
          id?: string
          last_checkin_date?: string | null
          longest_streak?: number
          status?: string
          target_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          why?: string | null
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          ai_response: string | null
          blocks: Json | null
          content: string
          created_at: string
          entry_type: Database["public"]["Enums"]["entry_type"]
          folder_id: string | null
          id: string
          is_favorite: boolean
          is_shared: boolean
          media_items: Json | null
          media_type: string | null
          media_url: string | null
          mood: string | null
          tags: string[] | null
          title: string | null
          unlock_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_response?: string | null
          blocks?: Json | null
          content: string
          created_at?: string
          entry_type: Database["public"]["Enums"]["entry_type"]
          folder_id?: string | null
          id?: string
          is_favorite?: boolean
          is_shared?: boolean
          media_items?: Json | null
          media_type?: string | null
          media_url?: string | null
          mood?: string | null
          tags?: string[] | null
          title?: string | null
          unlock_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_response?: string | null
          blocks?: Json | null
          content?: string
          created_at?: string
          entry_type?: Database["public"]["Enums"]["entry_type"]
          folder_id?: string | null
          id?: string
          is_favorite?: boolean
          is_shared?: boolean
          media_items?: Json | null
          media_type?: string | null
          media_url?: string | null
          mood?: string | null
          tags?: string[] | null
          title?: string | null
          unlock_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "journal_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_folders: {
        Row: {
          created_at: string
          emoji: string | null
          id: string
          is_auto: boolean
          name: string
          template_key: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji?: string | null
          id?: string
          is_auto?: boolean
          name: string
          template_key?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string | null
          id?: string
          is_auto?: boolean
          name?: string
          template_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string | null
          conversation_id: string
          created_at: string
          id: string
          kind: string
          media_type: string | null
          media_url: string | null
          reply_to_story_id: string | null
          sender_id: string
          viewed_by: string[]
        }
        Insert: {
          content?: string | null
          conversation_id: string
          created_at?: string
          id?: string
          kind?: string
          media_type?: string | null
          media_url?: string | null
          reply_to_story_id?: string | null
          sender_id: string
          viewed_by?: string[]
        }
        Update: {
          content?: string | null
          conversation_id?: string
          created_at?: string
          id?: string
          kind?: string
          media_type?: string | null
          media_url?: string | null
          reply_to_story_id?: string | null
          sender_id?: string
          viewed_by?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          invite_code: string | null
          is_premium: boolean
          profile_answers: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          invite_code?: string | null
          is_premium?: boolean
          profile_answers?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          invite_code?: string | null
          is_premium?: boolean
          profile_answers?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          bucket_minute: string
          count: number
          fn_name: string
          user_id: string
        }
        Insert: {
          bucket_minute: string
          count?: number
          fn_name: string
          user_id: string
        }
        Update: {
          bucket_minute?: string
          count?: number
          fn_name?: string
          user_id?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          caption: string | null
          created_at: string
          expires_at: string
          id: string
          media_type: string
          media_url: string
          save_to_archive: boolean
          user_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url: string
          save_to_archive?: boolean
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url?: string
          save_to_archive?: boolean
          user_id?: string
        }
        Relationships: []
      }
      story_likes: {
        Row: {
          created_at: string
          story_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_likes_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_views: {
        Row: {
          created_at: string
          story_id: string
          viewer_id: string
        }
        Insert: {
          created_at?: string
          story_id: string
          viewer_id: string
        }
        Update: {
          created_at?: string
          story_id?: string
          viewer_id?: string
        }
        Relationships: []
      }
      streak_freezes: {
        Row: {
          created_at: string
          id: string
          used_for_date: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          used_for_date: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          used_for_date?: string
          user_id?: string
        }
        Relationships: []
      }
      user_inventory: {
        Row: {
          acquired_at: string
          id: string
          item_id: string
          item_type: string
          quantity: number
          user_id: string
        }
        Insert: {
          acquired_at?: string
          id?: string
          item_id: string
          item_type: string
          quantity?: number
          user_id: string
        }
        Update: {
          acquired_at?: string
          id?: string
          item_id?: string
          item_type?: string
          quantity?: number
          user_id?: string
        }
        Relationships: []
      }
      user_presence: {
        Row: {
          is_online: boolean
          last_seen_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          is_online?: boolean
          last_seen_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          is_online?: boolean
          last_seen_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_rewards: {
        Row: {
          created_at: string | null
          expires_at: string
          id: string
          reward_id: string
          reward_type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          expires_at: string
          id?: string
          reward_id: string
          reward_type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          expires_at?: string
          id?: string
          reward_id?: string
          reward_type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_streak: {
        Row: {
          current_streak: number
          last_active_date: string | null
          longest_streak: number
          updated_at: string
          user_id: string
        }
        Insert: {
          current_streak?: number
          last_active_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          last_active_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_xp: {
        Row: {
          gems: number
          league: string
          updated_at: string
          user_id: string
          week_started_at: string
          week_xp: number
          xp: number
        }
        Insert: {
          gems?: number
          league?: string
          updated_at?: string
          user_id: string
          week_started_at?: string
          week_xp?: number
          xp?: number
        }
        Update: {
          gems?: number
          league?: string
          updated_at?: string
          user_id?: string
          week_started_at?: string
          week_xp?: number
          xp?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bump_quest: {
        Args: { _key: string; _user_id: string }
        Returns: undefined
      }
      claim_daily_quest: { Args: { _quest_id: string }; Returns: Json }
      claim_streak_chest: { Args: { _chest_day: number }; Returns: Json }
      find_profile_by_invite: {
        Args: { _code: string }
        Returns: {
          display_name: string
          user_id: string
        }[]
      }
      generate_invite_code: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_conversation_member: {
        Args: { _conv_id: string; _user_id: string }
        Returns: boolean
      }
      seed_daily_quests: {
        Args: never
        Returns: {
          claimed: boolean
          completed: boolean
          created_at: string
          id: string
          progress: number
          quest_date: string
          quest_key: string
          target: number
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "daily_quests"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      set_presence: { Args: { _online: boolean }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      entry_type:
        | "stories"
        | "thoughts"
        | "mood"
        | "quotes"
        | "dreams"
        | "highlights"
        | "lows"
        | "posts"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      entry_type: [
        "stories",
        "thoughts",
        "mood",
        "quotes",
        "dreams",
        "highlights",
        "lows",
        "posts",
      ],
    },
  },
} as const
