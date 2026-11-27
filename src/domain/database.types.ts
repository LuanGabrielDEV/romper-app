// Gerado por scripts/gen-types.sh — não edite à mão.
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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      access_grants: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          invite_code: string | null
          source: Database["public"]["Enums"]["access_grant_source"]
          starts_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          invite_code?: string | null
          source: Database["public"]["Enums"]["access_grant_source"]
          starts_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          invite_code?: string | null
          source?: Database["public"]["Enums"]["access_grant_source"]
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_grants_invite_code_fkey"
            columns: ["invite_code"]
            isOneToOne: false
            referencedRelation: "invite_codes"
            referencedColumns: ["code"]
          },
        ]
      }
      account_deletion_requests: {
        Row: {
          canceled_at: string | null
          completed_at: string | null
          requested_at: string
          scheduled_for: string
          user_id: string
        }
        Insert: {
          canceled_at?: string | null
          completed_at?: string | null
          requested_at?: string
          scheduled_for: string
          user_id: string
        }
        Update: {
          canceled_at?: string | null
          completed_at?: string | null
          requested_at?: string
          scheduled_for?: string
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          account_deletion_grace_days: number
          assessment_threshold: number
          audio_completion_ratio: number
          current_privacy_version: string
          current_terms_version: string
          day_rollover_hour: number
          default_planned_days: number
          free_journey_days: number
          id: boolean
          max_days_per_local_day: number | null
          past_due_grace_days: number
          unlock_policy: Database["public"]["Enums"]["unlock_policy"]
          updated_at: string
        }
        Insert: {
          account_deletion_grace_days?: number
          assessment_threshold?: number
          audio_completion_ratio?: number
          current_privacy_version?: string
          current_terms_version?: string
          day_rollover_hour?: number
          default_planned_days?: number
          free_journey_days?: number
          id?: boolean
          max_days_per_local_day?: number | null
          past_due_grace_days?: number
          unlock_policy?: Database["public"]["Enums"]["unlock_policy"]
          updated_at?: string
        }
        Update: {
          account_deletion_grace_days?: number
          assessment_threshold?: number
          audio_completion_ratio?: number
          current_privacy_version?: string
          current_terms_version?: string
          day_rollover_hour?: number
          default_planned_days?: number
          free_journey_days?: number
          id?: boolean
          max_days_per_local_day?: number | null
          past_due_grace_days?: number
          unlock_policy?: Database["public"]["Enums"]["unlock_policy"]
          updated_at?: string
        }
        Relationships: []
      }
      assessment_answers: {
        Row: {
          answered_at: string
          attempt_id: string
          question_id: string
          user_id: string
          value: number
        }
        Insert: {
          answered_at?: string
          attempt_id: string
          question_id: string
          user_id?: string
          value: number
        }
        Update: {
          answered_at?: string
          attempt_id?: string
          question_id?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "assessment_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "assessment_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "assessment_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_attempts: {
        Row: {
          completed_at: string | null
          confidence_baseline: number | null
          id: string
          recommended_stage: Database["public"]["Enums"]["romper_stage"] | null
          stage_scores: Json | null
          started_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          confidence_baseline?: number | null
          id?: string
          recommended_stage?: Database["public"]["Enums"]["romper_stage"] | null
          stage_scores?: Json | null
          started_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          confidence_baseline?: number | null
          id?: string
          recommended_stage?: Database["public"]["Enums"]["romper_stage"] | null
          stage_scores?: Json | null
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      assessment_questions: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          position: number
          prompt: string
          reverse_scored: boolean
          stage: Database["public"]["Enums"]["romper_stage"]
          updated_at: string
          weight: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          position: number
          prompt: string
          reverse_scored?: boolean
          stage: Database["public"]["Enums"]["romper_stage"]
          updated_at?: string
          weight?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          position?: number
          prompt?: string
          reverse_scored?: boolean
          stage?: Database["public"]["Enums"]["romper_stage"]
          updated_at?: string
          weight?: number
        }
        Relationships: []
      }
      billing_customers: {
        Row: {
          created_at: string
          id: string
          provider: string
          provider_customer_id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          provider?: string
          provider_customer_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          provider?: string
          provider_customer_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      billing_events: {
        Row: {
          attempts: number
          error: string | null
          event_type: string
          id: number
          payload: Json
          processed_at: string | null
          provider: string
          provider_event_id: string
          received_at: string
        }
        Insert: {
          attempts?: number
          error?: string | null
          event_type: string
          id?: never
          payload: Json
          processed_at?: string | null
          provider?: string
          provider_event_id: string
          received_at?: string
        }
        Update: {
          attempts?: number
          error?: string | null
          event_type?: string
          id?: never
          payload?: Json
          processed_at?: string | null
          provider?: string
          provider_event_id?: string
          received_at?: string
        }
        Relationships: []
      }
      confidence_checkins: {
        Row: {
          created_at: string
          id: number
          score: number
          source: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: never
          score: number
          source?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: never
          score?: number
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      consents: {
        Row: {
          created_at: string
          granted: boolean
          id: number
          kind: Database["public"]["Enums"]["consent_kind"]
          user_id: string
          version: string
        }
        Insert: {
          created_at?: string
          granted: boolean
          id?: never
          kind: Database["public"]["Enums"]["consent_kind"]
          user_id?: string
          version: string
        }
        Update: {
          created_at?: string
          granted?: boolean
          id?: never
          kind?: Database["public"]["Enums"]["consent_kind"]
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      day_contents: {
        Row: {
          activity_instructions: string
          activity_minutes: number
          activity_title: string
          audio_duration_seconds: number | null
          audio_path: string | null
          reflection_question: string
          track_day_id: string
          updated_at: string
        }
        Insert: {
          activity_instructions: string
          activity_minutes?: number
          activity_title: string
          audio_duration_seconds?: number | null
          audio_path?: string | null
          reflection_question: string
          track_day_id: string
          updated_at?: string
        }
        Update: {
          activity_instructions?: string
          activity_minutes?: number
          activity_title?: string
          audio_duration_seconds?: number | null
          audio_path?: string | null
          reflection_question?: string
          track_day_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "day_contents_track_day_id_fkey"
            columns: ["track_day_id"]
            isOneToOne: true
            referencedRelation: "track_days"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_codes: {
        Row: {
          code: string
          created_at: string
          description: string | null
          expires_at: string | null
          grant_days: number
          is_active: boolean
          max_uses: number | null
          uses_count: number
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          expires_at?: string | null
          grant_days: number
          is_active?: boolean
          max_uses?: number | null
          uses_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          expires_at?: string | null
          grant_days?: number
          is_active?: boolean
          max_uses?: number | null
          uses_count?: number
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          body: string
          client_id: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["journal_kind"]
          title: string | null
          track_day_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          body: string
          client_id?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["journal_kind"]
          title?: string | null
          track_day_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["journal_kind"]
          title?: string | null
          track_day_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_track_day_id_fkey"
            columns: ["track_day_id"]
            isOneToOne: false
            referencedRelation: "track_days"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_log: {
        Row: {
          channel: Database["public"]["Enums"]["notification_channel"]
          id: number
          kind: Database["public"]["Enums"]["notification_kind"]
          local_date: string
          sent_at: string
          user_id: string
        }
        Insert: {
          channel: Database["public"]["Enums"]["notification_channel"]
          id?: never
          kind: Database["public"]["Enums"]["notification_kind"]
          local_date: string
          sent_at?: string
          user_id: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["notification_channel"]
          id?: never
          kind?: Database["public"]["Enums"]["notification_kind"]
          local_date?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          daily_reminder_enabled: boolean
          payment_reminders_enabled: boolean
          reengagement_enabled: boolean
          reminder_local_time: string
          updated_at: string
          user_id: string
        }
        Insert: {
          daily_reminder_enabled?: boolean
          payment_reminders_enabled?: boolean
          reengagement_enabled?: boolean
          reminder_local_time?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          daily_reminder_enabled?: boolean
          payment_reminders_enabled?: boolean
          reengagement_enabled?: boolean
          reminder_local_time?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          billing_type: Database["public"]["Enums"]["billing_type"]
          created_at: string
          due_date: string
          id: string
          invoice_url: string | null
          paid_at: string | null
          provider: string
          provider_payment_id: string
          status: Database["public"]["Enums"]["payment_status"]
          subscription_id: string | null
          updated_at: string
          user_id: string | null
          value_cents: number
        }
        Insert: {
          billing_type?: Database["public"]["Enums"]["billing_type"]
          created_at?: string
          due_date: string
          id?: string
          invoice_url?: string | null
          paid_at?: string | null
          provider?: string
          provider_payment_id: string
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          updated_at?: string
          user_id?: string | null
          value_cents: number
        }
        Update: {
          billing_type?: Database["public"]["Enums"]["billing_type"]
          created_at?: string
          due_date?: string
          id?: string
          invoice_url?: string | null
          paid_at?: string | null
          provider?: string
          provider_payment_id?: string
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          updated_at?: string
          user_id?: string | null
          value_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          code: string
          created_at: string
          id: string
          interval: Database["public"]["Enums"]["plan_interval"]
          is_active: boolean
          name: string
          price_cents: number | null
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          interval: Database["public"]["Enums"]["plan_interval"]
          is_active?: boolean
          name: string
          price_cents?: number | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          interval?: Database["public"]["Enums"]["plan_interval"]
          is_active?: boolean
          name?: string
          price_cents?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          current_track_id: string | null
          display_name: string | null
          id: string
          onboarding_completed_at: string | null
          recommended_stage: Database["public"]["Enums"]["romper_stage"] | null
          timezone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_track_id?: string | null
          display_name?: string | null
          id: string
          onboarding_completed_at?: string | null
          recommended_stage?: Database["public"]["Enums"]["romper_stage"] | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_track_id?: string | null
          display_name?: string | null
          id?: string
          onboarding_completed_at?: string | null
          recommended_stage?: Database["public"]["Enums"]["romper_stage"] | null
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_current_track_id_fkey"
            columns: ["current_track_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string
          endpoint: string
          failure_count: number
          id: string
          last_used_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth_key: string
          created_at?: string
          endpoint: string
          failure_count?: number
          id?: string
          last_used_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id?: string
        }
        Update: {
          auth_key?: string
          created_at?: string
          endpoint?: string
          failure_count?: number
          id?: string
          last_used_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          billing_type: Database["public"]["Enums"]["billing_type"]
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          current_period_end: string | null
          id: string
          plan_id: string
          provider: string
          provider_subscription_id: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
          user_id: string | null
        }
        Insert: {
          billing_type?: Database["public"]["Enums"]["billing_type"]
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          plan_id: string
          provider?: string
          provider_subscription_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          billing_type?: Database["public"]["Enums"]["billing_type"]
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          plan_id?: string
          provider?: string
          provider_subscription_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      track_days: {
        Row: {
          access_tier: Database["public"]["Enums"]["access_tier"]
          created_at: string
          day_number: number
          id: string
          is_published: boolean
          publish_at: string | null
          summary: string | null
          title: string
          track_id: string
          updated_at: string
        }
        Insert: {
          access_tier?: Database["public"]["Enums"]["access_tier"]
          created_at?: string
          day_number: number
          id?: string
          is_published?: boolean
          publish_at?: string | null
          summary?: string | null
          title: string
          track_id: string
          updated_at?: string
        }
        Update: {
          access_tier?: Database["public"]["Enums"]["access_tier"]
          created_at?: string
          day_number?: number
          id?: string
          is_published?: boolean
          publish_at?: string | null
          summary?: string | null
          title?: string
          track_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "track_days_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      track_enrollments: {
        Row: {
          completed_at: string | null
          source: Database["public"]["Enums"]["enrollment_source"]
          started_at: string
          track_id: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          source: Database["public"]["Enums"]["enrollment_source"]
          started_at?: string
          track_id: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          source?: Database["public"]["Enums"]["enrollment_source"]
          started_at?: string
          track_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "track_enrollments_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      tracks: {
        Row: {
          cover_path: string | null
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          planned_days: number
          position: number
          stage: Database["public"]["Enums"]["romper_stage"]
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          cover_path?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          planned_days?: number
          position: number
          stage: Database["public"]["Enums"]["romper_stage"]
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          cover_path?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          planned_days?: number
          position?: number
          stage?: Database["public"]["Enums"]["romper_stage"]
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_active_dates: {
        Row: {
          active_date: string
          days_completed: number
          user_id: string
        }
        Insert: {
          active_date: string
          days_completed?: number
          user_id: string
        }
        Update: {
          active_date?: string
          days_completed?: number
          user_id?: string
        }
        Relationships: []
      }
      user_day_progress: {
        Row: {
          activity_done_at: string | null
          audio_completed_at: string | null
          audio_max_position_seconds: number
          available_from: string
          completed_at: string | null
          granted_free: boolean
          local_completed_date: string | null
          question_answered_at: string | null
          track_day_id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          activity_done_at?: string | null
          audio_completed_at?: string | null
          audio_max_position_seconds?: number
          available_from?: string
          completed_at?: string | null
          granted_free?: boolean
          local_completed_date?: string | null
          question_answered_at?: string | null
          track_day_id: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          activity_done_at?: string | null
          audio_completed_at?: string | null
          audio_max_position_seconds?: number
          available_from?: string
          completed_at?: string | null
          granted_free?: boolean
          local_completed_date?: string | null
          question_answered_at?: string | null
          track_day_id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_day_progress_track_day_id_fkey"
            columns: ["track_day_id"]
            isOneToOne: false
            referencedRelation: "track_days"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_stats: {
        Row: {
          active_days: number
          current_streak: number
          last_active_date: string | null
          longest_streak: number
          total_days_completed: number
          updated_at: string
          user_id: string
        }
        Insert: {
          active_days?: number
          current_streak?: number
          last_active_date?: string | null
          longest_streak?: number
          total_days_completed?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          active_days?: number
          current_streak?: number
          last_active_date?: string | null
          longest_streak?: number
          total_days_completed?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_evolution_summary: {
        Row: {
          actions: number | null
          active_days: number | null
          confidence_baseline: number | null
          confidence_current: number | null
          current_streak: number | null
          last_active_date: string | null
          longest_streak: number | null
          total_days_completed: number | null
          user_id: string | null
          victories: number | null
        }
        Insert: {
          actions?: never
          active_days?: number | null
          confidence_baseline?: never
          confidence_current?: never
          current_streak?: never
          last_active_date?: string | null
          longest_streak?: number | null
          total_days_completed?: number | null
          user_id?: string | null
          victories?: never
        }
        Update: {
          actions?: never
          active_days?: number | null
          confidence_baseline?: never
          confidence_current?: never
          current_streak?: never
          last_active_date?: string | null
          longest_streak?: number | null
          total_days_completed?: number | null
          user_id?: string | null
          victories?: never
        }
        Relationships: []
      }
      v_weekly_activity: {
        Row: {
          active_days: number | null
          days_completed: number | null
          user_id: string | null
          week_start: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      cancel_account_deletion: { Args: never; Returns: undefined }
      complete_account_deletion: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      finish_assessment: {
        Args: { p_attempt_id: string; p_confidence: number }
        Returns: Json
      }
      get_entitlement: { Args: never; Returns: Json }
      get_today: { Args: never; Returns: Json }
      ingest_billing_event: {
        Args: {
          p_event_type: string
          p_payload: Json
          p_provider_event_id: string
        }
        Returns: string
      }
      mark_activity_done: { Args: { p_track_day_id: string }; Returns: Json }
      prepare_account_deletion: { Args: { p_user_id: string }; Returns: Json }
      purge_billing_payloads: {
        Args: { p_older_than?: string }
        Returns: number
      }
      record_audio_progress: {
        Args: { p_position_seconds: number; p_track_day_id: string }
        Returns: Json
      }
      redeem_invite: { Args: { p_code: string }; Returns: Json }
      request_account_deletion: { Args: never; Returns: string }
      retry_billing_events: { Args: { p_limit?: number }; Returns: Json }
      start_assessment: { Args: never; Returns: string }
      start_track: { Args: { p_track_id: string }; Returns: Json }
    }
    Enums: {
      access_grant_source: "invite" | "admin"
      access_tier: "free" | "paid"
      app_role: "user" | "admin"
      billing_type: "undefined" | "pix" | "credit_card"
      consent_kind:
        | "terms"
        | "privacy"
        | "push_notifications"
        | "email_marketing"
      enrollment_source: "assessment" | "manual" | "progression"
      journal_kind: "free" | "reflection_answer" | "victory" | "action"
      notification_channel: "push" | "email"
      notification_kind: "daily_reminder" | "reengagement" | "payment_reminder"
      payment_status:
        | "pending"
        | "confirmed"
        | "received"
        | "overdue"
        | "refunded"
        | "canceled"
      plan_interval: "monthly" | "yearly"
      romper_stage: "reconhecer" | "romper" | "mudar_relacao" | "partir_acao"
      subscription_status:
        | "pending"
        | "active"
        | "past_due"
        | "canceled"
        | "expired"
      unlock_policy: "completion" | "completion_and_calendar"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      access_grant_source: ["invite", "admin"],
      access_tier: ["free", "paid"],
      app_role: ["user", "admin"],
      billing_type: ["undefined", "pix", "credit_card"],
      consent_kind: [
        "terms",
        "privacy",
        "push_notifications",
        "email_marketing",
      ],
      enrollment_source: ["assessment", "manual", "progression"],
      journal_kind: ["free", "reflection_answer", "victory", "action"],
      notification_channel: ["push", "email"],
      notification_kind: ["daily_reminder", "reengagement", "payment_reminder"],
      payment_status: [
        "pending",
        "confirmed",
        "received",
        "overdue",
        "refunded",
        "canceled",
      ],
      plan_interval: ["monthly", "yearly"],
      romper_stage: ["reconhecer", "romper", "mudar_relacao", "partir_acao"],
      subscription_status: [
        "pending",
        "active",
        "past_due",
        "canceled",
        "expired",
      ],
      unlock_policy: ["completion", "completion_and_calendar"],
    },
  },
} as const
