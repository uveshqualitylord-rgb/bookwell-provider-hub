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
      audit_log: {
        Row: {
          action: string
          actor_name: string
          actor_role: string
          at: string
          category: string
          code: string
          id: string
          ip: string
          severity: string
          target: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_name?: string
          actor_role?: string
          at?: string
          category?: string
          code?: string
          id?: string
          ip?: string
          severity?: string
          target?: string
        }
        Update: {
          action?: string
          actor_name?: string
          actor_role?: string
          at?: string
          category?: string
          code?: string
          id?: string
          ip?: string
          severity?: string
          target?: string
        }
        Relationships: []
      }
      booking_cases: {
        Row: {
          admin_note: string
          booking_id: string
          created_at: string
          customer_id: string | null
          decided_at: string | null
          forwarded_at: string | null
          id: string
          kind: Database["public"]["Enums"]["case_kind"]
          provider_id: string | null
          provider_opinion: string
          provider_responded_at: string | null
          reason_category: string
          reason_detail: string
          refund_amount: number
          refund_percent: number
          status: Database["public"]["Enums"]["case_status"]
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          booking_id: string
          created_at?: string
          customer_id?: string | null
          decided_at?: string | null
          forwarded_at?: string | null
          id?: string
          kind: Database["public"]["Enums"]["case_kind"]
          provider_id?: string | null
          provider_opinion?: string
          provider_responded_at?: string | null
          reason_category?: string
          reason_detail?: string
          refund_amount?: number
          refund_percent?: number
          status?: Database["public"]["Enums"]["case_status"]
        }
        Update: {
          admin_note?: string
          booking_id?: string
          created_at?: string
          customer_id?: string | null
          decided_at?: string | null
          forwarded_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["case_kind"]
          provider_id?: string | null
          provider_opinion?: string
          provider_responded_at?: string | null
          reason_category?: string
          reason_detail?: string
          refund_amount?: number
          refund_percent?: number
          status?: Database["public"]["Enums"]["case_status"]
        }
        Relationships: [
          {
            foreignKeyName: "booking_cases_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_cases_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_cases_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_reschedules: {
        Row: {
          booking_id: string
          created_at: string
          customer_id: string | null
          decided_at: string | null
          id: string
          new_slot_date: string
          new_slot_time: string
          old_slot_date: string
          old_slot_time: string
          provider_id: string
          provider_note: string
          reason: string
          status: Database["public"]["Enums"]["reschedule_status"]
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          customer_id?: string | null
          decided_at?: string | null
          id?: string
          new_slot_date: string
          new_slot_time: string
          old_slot_date: string
          old_slot_time: string
          provider_id: string
          provider_note?: string
          reason?: string
          status?: Database["public"]["Enums"]["reschedule_status"]
        }
        Update: {
          booking_id?: string
          created_at?: string
          customer_id?: string | null
          decided_at?: string | null
          id?: string
          new_slot_date?: string
          new_slot_time?: string
          old_slot_date?: string
          old_slot_time?: string
          provider_id?: string
          provider_note?: string
          reason?: string
          status?: Database["public"]["Enums"]["reschedule_status"]
        }
        Relationships: [
          {
            foreignKeyName: "booking_reschedules_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_reschedules_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_reschedules_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          amount_paid: number | null
          booking_fee: number
          cancel_reason: string
          code: string
          created_at: string
          customer_email: string
          customer_id: string | null
          customer_name: string
          discount_amount: number
          duration_min: number
          id: string
          note: string
          paid_at: string | null
          payment: Database["public"]["Enums"]["payment_status"]
          price: number
          promo_code: string | null
          provider_id: string
          receipt_no: string | null
          refund_amount: number
          refund_percent: number
          refund_state: string
          refunded_at: string | null
          reschedule_count: number
          reviewed: boolean
          service_id: string
          slot_date: string
          slot_time: string
          status: Database["public"]["Enums"]["booking_status"]
          stripe_customer_id: string | null
          stripe_payment_intent_id: string | null
          stripe_refund_id: string | null
          stripe_session_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number | null
          booking_fee?: number
          cancel_reason?: string
          code?: string
          created_at?: string
          customer_email?: string
          customer_id?: string | null
          customer_name?: string
          discount_amount?: number
          duration_min?: number
          id?: string
          note?: string
          paid_at?: string | null
          payment?: Database["public"]["Enums"]["payment_status"]
          price?: number
          promo_code?: string | null
          provider_id: string
          receipt_no?: string | null
          refund_amount?: number
          refund_percent?: number
          refund_state?: string
          refunded_at?: string | null
          reschedule_count?: number
          reviewed?: boolean
          service_id: string
          slot_date: string
          slot_time: string
          status?: Database["public"]["Enums"]["booking_status"]
          stripe_customer_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_refund_id?: string | null
          stripe_session_id?: string | null
        }
        Update: {
          amount_paid?: number | null
          booking_fee?: number
          cancel_reason?: string
          code?: string
          created_at?: string
          customer_email?: string
          customer_id?: string | null
          customer_name?: string
          discount_amount?: number
          duration_min?: number
          id?: string
          note?: string
          paid_at?: string | null
          payment?: Database["public"]["Enums"]["payment_status"]
          price?: number
          promo_code?: string | null
          provider_id?: string
          receipt_no?: string | null
          refund_amount?: number
          refund_percent?: number
          refund_state?: string
          refunded_at?: string | null
          reschedule_count?: number
          reviewed?: boolean
          service_id?: string
          slot_date?: string
          slot_time?: string
          status?: Database["public"]["Enums"]["booking_status"]
          stripe_customer_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_refund_id?: string | null
          stripe_session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      conversations: {
        Row: {
          admin_thread: boolean
          created_at: string
          id: string
          kind: string
          last_message_at: string
          subject: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          admin_thread?: boolean
          created_at?: string
          id?: string
          kind?: string
          last_message_at?: string
          subject?: string
          user_a: string
          user_b: string
        }
        Update: {
          admin_thread?: boolean
          created_at?: string
          id?: string
          kind?: string
          last_message_at?: string
          subject?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_user_map: {
        Row: {
          auth_user_id: string | null
          created_at: string
          email: string
          legacy_role: Database["public"]["Enums"]["app_role"]
          legacy_user_id: string
          linked_at: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          email: string
          legacy_role: Database["public"]["Enums"]["app_role"]
          legacy_user_id: string
          linked_at?: string | null
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          email?: string
          legacy_role?: Database["public"]["Enums"]["app_role"]
          legacy_user_id?: string
          linked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "legacy_user_map_legacy_user_id_fkey"
            columns: ["legacy_user_id"]
            isOneToOne: true
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          is_active: boolean
          max_uses: number
          percent_off: number
          provider_id: string
          service_id: string | null
          starts_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          is_active?: boolean
          max_uses: number
          percent_off: number
          provider_id: string
          service_id?: string | null
          starts_at: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          is_active?: boolean
          max_uses?: number
          percent_off?: number
          provider_id?: string
          service_id?: string | null
          starts_at?: string
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "promo_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_codes_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_codes_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_redemptions: {
        Row: {
          booking_id: string
          created_at: string
          customer_id: string | null
          discount_amount: number
          id: string
          promo_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          customer_id?: string | null
          discount_amount?: number
          id?: string
          promo_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          customer_id?: string | null
          discount_amount?: number
          id?: string
          promo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promo_redemptions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_redemptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_redemptions_promo_id_fkey"
            columns: ["promo_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_availability: {
        Row: {
          day_of_week: number
          enabled: boolean
          end_time: string
          id: string
          provider_id: string
          start_time: string
        }
        ComputedFields: never
        Insert: {
          day_of_week: number
          enabled?: boolean
          end_time?: string
          id?: string
          provider_id: string
          start_time?: string
        }
        Update: {
          day_of_week?: number
          enabled?: boolean
          end_time?: string
          id?: string
          provider_id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_availability_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      providers: {
        Row: {
          bio: string
          bookings_done: number
          buffer_minutes: number
          business: string
          categories: string[]
          code: string
          created_at: string
          headline: string
          id: string
          image_alt: string
          image_url: string
          location: string
          name: string
          rating: number
          reply_minutes: number
          review_count: number
          user_id: string | null
          work_days: number[]
          years_experience: number
        }
        ComputedFields: never
        Insert: {
          bio?: string
          bookings_done?: number
          buffer_minutes?: number
          business?: string
          categories?: string[]
          code: string
          created_at?: string
          headline?: string
          id?: string
          image_alt?: string
          image_url?: string
          location?: string
          name: string
          rating?: number
          reply_minutes?: number
          review_count?: number
          user_id?: string | null
          work_days?: number[]
          years_experience?: number
        }
        Update: {
          bio?: string
          bookings_done?: number
          buffer_minutes?: number
          business?: string
          categories?: string[]
          code?: string
          created_at?: string
          headline?: string
          id?: string
          image_alt?: string
          image_url?: string
          location?: string
          name?: string
          rating?: number
          reply_minutes?: number
          review_count?: number
          user_id?: string | null
          work_days?: number[]
          years_experience?: number
        }
        Relationships: [
          {
            foreignKeyName: "providers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reported_content: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_id: string | null
          status: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reported_content_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          author_alt: string
          author_id: string | null
          author_image: string
          author_name: string
          body: string
          booking_id: string | null
          created_at: string
          helpful: number
          id: string
          provider_id: string
          rating: number
          service_id: string
        }
        ComputedFields: never
        Insert: {
          author_alt?: string
          author_id?: string | null
          author_image?: string
          author_name?: string
          body?: string
          booking_id?: string | null
          created_at?: string
          helpful?: number
          id?: string
          provider_id: string
          rating: number
          service_id: string
        }
        Update: {
          author_alt?: string
          author_id?: string | null
          author_image?: string
          author_name?: string
          body?: string
          booking_id?: string | null
          created_at?: string
          helpful?: number
          id?: string
          provider_id?: string
          rating?: number
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          category: string
          code: string
          created_at: string
          description: string
          duration_min: number
          featured: boolean
          flag_reason: string
          id: string
          image_alt: string
          image_url: string
          is_active: boolean
          location: string
          moderation: Database["public"]["Enums"]["moderation_state"]
          next_available: string
          price: number
          provider_id: string
          rating: number
          review_count: number
          tags: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          code: string
          created_at?: string
          description?: string
          duration_min?: number
          featured?: boolean
          flag_reason?: string
          id?: string
          image_alt?: string
          image_url?: string
          is_active?: boolean
          location?: string
          moderation?: Database["public"]["Enums"]["moderation_state"]
          next_available?: string
          price?: number
          provider_id: string
          rating?: number
          review_count?: number
          tags?: string[]
          title: string
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          description?: string
          duration_min?: number
          featured?: boolean
          flag_reason?: string
          id?: string
          image_alt?: string
          image_url?: string
          is_active?: boolean
          location?: string
          moderation?: Database["public"]["Enums"]["moderation_state"]
          next_available?: string
          price?: number
          provider_id?: string
          rating?: number
          review_count?: number
          tags?: string[]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          avatar_alt: string
          avatar_url: string
          bio: string
          city: string
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string
          status: Database["public"]["Enums"]["account_status"]
          zip: string
        }
        ComputedFields: never
        Insert: {
          avatar_alt?: string
          avatar_url?: string
          bio?: string
          city?: string
          created_at?: string
          email: string
          full_name?: string
          id: string
          phone?: string
          status?: Database["public"]["Enums"]["account_status"]
          zip?: string
        }
        Update: {
          avatar_alt?: string
          avatar_url?: string
          bio?: string
          city?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string
          status?: Database["public"]["Enums"]["account_status"]
          zip?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_create_promo_code: {
        Args: {
          p_code: string
          p_ends_at: string
          p_max_uses: number
          p_percent_off: number
          p_provider_id: string
          p_service_id: string
          p_starts_at: string
        }
        Returns: Json
      }
      admin_list_user_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_alt: string
          avatar_url: string
          bio: string
          city: string
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string
          role: string
          status: Database["public"]["Enums"]["account_status"]
          zip: string
        }[]
      }
      analytics_category_volume: {
        Args: Record<PropertyKey, never>
        Returns: {
          bookings: number
          category: string
        }[]
      }
      analytics_daily_bookings: {
        Args: Record<PropertyKey, never>
        Returns: {
          bookings: number
          cancelled: number
          day: string
        }[]
      }
      cancel_booking_with_refund: {
        Args: {
          p_booking_id: string
          p_reason_category: string
          p_reason_detail: string
        }
        Returns: Json
      }
      conversation_participants: {
        Args: { p_conversation_id: string }
        Returns: {
          avatar_url: string
          full_name: string
          id: string
          role: string
        }[]
      }
      create_booking: {
        Args: {
          p_note: string
          p_promo_code?: string
          p_provider_id?: string
          p_service_id: string
          p_slot_date: string
          p_slot_time: string
        }
        Returns: Json
      }
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      current_profile_id: { Args: Record<PropertyKey, never>; Returns: string }
      decide_refund_case: {
        Args: { p_admin_note?: string; p_approve: boolean; p_case_id: string }
        Returns: Json
      }
      forward_case_to_provider: {
        Args: { p_admin_note?: string; p_case_id: string }
        Returns: Json
      }
      get_taken_slots: {
        Args: { p_from: string; p_to: string }
        Returns: {
          provider_code: string
          slot_date: string
          slot_time: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_conversation_member: {
        Args: { p_conversation_id: string }
        Returns: boolean
      }
      link_legacy_user: {
        Args: { p_auth_user_id: string; p_email: string }
        Returns: Json
      }
      list_admin_contacts: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          full_name: string
          id: string
        }[]
      }
      mark_booking_paid: {
        Args: {
          p_amount: number
          p_booking_id: string
          p_customer_id: string
          p_payment_intent_id: string
          p_session_id: string
        }
        Returns: Json
      }
      mark_booking_payment_failed: {
        Args: { p_booking_id: string; p_session_id: string }
        Returns: Json
      }
      mark_booking_refunded: {
        Args: { p_amount: number; p_booking_id: string; p_refund_id: string }
        Returns: Json
      }
      moderate_service: {
        Args: {
          p_service_id: string
          p_state: Database["public"]["Enums"]["moderation_state"]
        }
        Returns: Json
      }
      my_provider_id: { Args: Record<PropertyKey, never>; Returns: string }
      preview_cancellation: { Args: { p_booking_id: string }; Returns: Json }
      promo_invalid_reason: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["promo_codes"]["Row"],
            Database["public"]["Tables"]["promo_codes"]["ComputedFields"]
          >
          p_provider_id: string
          p_service_id: string
        }
        Returns: string
      }
      provider_respond_to_case: {
        Args: { p_case_id: string; p_opinion: string }
        Returns: Json
      }
      refund_percent_for: {
        Args: { p_slot_date: string; p_slot_time: string }
        Returns: number
      }
      report_content: {
        Args: { p_reason: string; p_target_id: string; p_target_type: string }
        Returns: Json
      }
      request_booking_refund: {
        Args: {
          p_booking_id: string
          p_reason_category: string
          p_reason_detail: string
        }
        Returns: Json
      }
      request_reschedule: {
        Args: {
          p_booking_id: string
          p_new_date: string
          p_new_time: string
          p_reason?: string
        }
        Returns: Json
      }
      respond_to_reschedule: {
        Args: { p_approve: boolean; p_note?: string; p_request_id: string }
        Returns: Json
      }
      role_for_profile: { Args: { p_profile_id: string }; Returns: string }
      set_booking_status: {
        Args: {
          p_booking_id: string
          p_reason?: string
          p_status: Database["public"]["Enums"]["booking_status"]
        }
        Returns: Json
      }
      set_user_status: {
        Args: {
          p_is_approval?: boolean
          p_status: Database["public"]["Enums"]["account_status"]
          p_user_id: string
        }
        Returns: Json
      }
      start_conversation: {
        Args: { p_kind?: string; p_other_user_id: string; p_subject?: string }
        Returns: Json
      }
      submit_review: {
        Args: { p_body: string; p_booking_id: string; p_rating: number }
        Returns: Json
      }
      validate_promo_code: {
        Args: { p_code: string; p_provider_id?: string; p_service_id: string }
        Returns: Json
      }
      withdraw_reschedule: { Args: { p_request_id: string }; Returns: Json }
      write_audit: {
        Args: {
          p_action: string
          p_actor_name: string
          p_actor_role: string
          p_category: string
          p_severity: string
          p_target: string
        }
        Returns: undefined
      }
    }
    Enums: {
      account_status: "Active" | "Suspended" | "Pending Approval"
      app_role: "customer" | "provider" | "admin"
      booking_status:
        | "Pending"
        | "Confirmed"
        | "In Progress"
        | "Completed"
        | "Rejected"
        | "Cancelled"
        | "No-show"
      case_kind: "cancellation" | "refund_request"
      case_status:
        | "Pending Review"
        | "With Provider"
        | "Provider Responded"
        | "Approved"
        | "Rejected"
        | "Refunded"
        | "Closed"
      moderation_state: "Live" | "Hidden" | "Flagged"
      payment_status: "Paid" | "Pay at venue" | "Refunded" | "Unpaid" | "Failed"
      report_status: "Open" | "Resolved" | "Dismissed"
      reschedule_status: "Pending" | "Approved" | "Declined" | "Withdrawn"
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
      account_status: ["Active", "Suspended", "Pending Approval"],
      app_role: ["customer", "provider", "admin"],
      booking_status: [
        "Pending",
        "Confirmed",
        "In Progress",
        "Completed",
        "Rejected",
        "Cancelled",
        "No-show",
      ],
      case_kind: ["cancellation", "refund_request"],
      case_status: [
        "Pending Review",
        "With Provider",
        "Provider Responded",
        "Approved",
        "Rejected",
        "Refunded",
        "Closed",
      ],
      moderation_state: ["Live", "Hidden", "Flagged"],
      payment_status: ["Paid", "Pay at venue", "Refunded", "Unpaid", "Failed"],
      report_status: ["Open", "Resolved", "Dismissed"],
      reschedule_status: ["Pending", "Approved", "Declined", "Withdrawn"],
    },
  },
} as const
