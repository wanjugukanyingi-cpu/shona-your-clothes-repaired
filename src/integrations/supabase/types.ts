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
      approved_repair_photos: {
        Row: {
          created_at: string
          path: string
          user_id: string
        }
        Insert: {
          created_at?: string
          path: string
          user_id: string
        }
        Update: {
          created_at?: string
          path?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_events: {
        Row: {
          attempts: number
          created_at: string
          event_key: string
          event_type: string
          id: string
          status: string
          user_id: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          event_key: string
          event_type: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_key?: string
          event_type?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          consent_at: string | null
          marketing_opt_in: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          consent_at?: string | null
          marketing_opt_in?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          consent_at?: string | null
          marketing_opt_in?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      order_garments: {
        Row: {
          id: string
          image_path: string
          image_paths: Json
          issue: string
          location: string
          notes: string
          order_id: string
          repair_brief: Json | null
        }
        Insert: {
          id?: string
          image_path: string
          image_paths?: Json
          issue: string
          location?: string
          notes?: string
          order_id: string
          repair_brief?: Json | null
        }
        Update: {
          id?: string
          image_path?: string
          image_paths?: Json
          issue?: string
          location?: string
          notes?: string
          order_id?: string
          repair_brief?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "order_garments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          delivery_date: string
          delivery_fee: number
          delivery_partner_id: string | null
          delivery_time: string
          id: string
          neighborhood: string | null
          pickup_date: string
          pickup_time: string
          repair_cost: number
          requested_tailor: string
          service_type: string
          status: string
          submission_key: string
          tailor_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          delivery_date: string
          delivery_fee: number
          delivery_partner_id?: string | null
          delivery_time: string
          id: string
          neighborhood?: string | null
          pickup_date: string
          pickup_time: string
          repair_cost: number
          requested_tailor: string
          service_type?: string
          status?: string
          submission_key: string
          tailor_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          delivery_date?: string
          delivery_fee?: number
          delivery_partner_id?: string | null
          delivery_time?: string
          id?: string
          neighborhood?: string | null
          pickup_date?: string
          pickup_time?: string
          repair_cost?: number
          requested_tailor?: string
          service_type?: string
          status?: string
          submission_key?: string
          tailor_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_delivery_partner_id_fkey"
            columns: ["delivery_partner_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_tailor_id_fkey"
            columns: ["tailor_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_applications: {
        Row: {
          checks: Json
          created_at: string
          id: string
          kind: string
          name: string
          neighborhood: string | null
          phone: string | null
          reason: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          status: string
        }
        Insert: {
          checks?: Json
          created_at?: string
          id?: string
          kind: string
          name: string
          neighborhood?: string | null
          phone?: string | null
          reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
        }
        Update: {
          checks?: Json
          created_at?: string
          id?: string
          kind?: string
          name?: string
          neighborhood?: string | null
          phone?: string | null
          reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
        }
        Relationships: []
      }
      repair_conversations: {
        Row: {
          ai_block_message: string | null
          ai_block_status: number | null
          brief: Json | null
          garment_key: string
          messages: Json
          photo_paths: Json
          reviewed_key: string | null
          tailor_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_block_message?: string | null
          ai_block_status?: number | null
          brief?: Json | null
          garment_key?: string
          messages?: Json
          photo_paths?: Json
          reviewed_key?: string | null
          tailor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_block_message?: string | null
          ai_block_status?: number | null
          brief?: Json | null
          garment_key?: string
          messages?: Json
          photo_paths?: Json
          reviewed_key?: string | null
          tailor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_history: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          outcome: string
          reason: string
          request_id: string
        }
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          outcome: string
          reason: string
          request_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          outcome?: string
          reason?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_history_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "support_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      support_requests: {
        Row: {
          concern: string
          created_at: string
          description: string
          id: string
          image_paths: Json
          order_id: string
          reviewer_id: string | null
          status: string
          user_id: string
        }
        Insert: {
          concern: string
          created_at?: string
          description?: string
          id?: string
          image_paths?: Json
          order_id: string
          reviewer_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          concern?: string
          created_at?: string
          description?: string
          id?: string
          image_paths?: Json
          order_id?: string
          reviewer_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
          phone: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          phone: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          phone?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      attach_shona_repair_details: {
        Args: { p_details: Json; p_order: string }
        Returns: undefined
      }
      create_shona_order: {
        Args: { p_data: Json; p_garments: Json; p_key: string }
        Returns: string
      }
      create_shona_order_with_briefs: {
        Args: { p_data: Json; p_garments: Json; p_key: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_shona_staff: { Args: never; Returns: boolean }
      resolve_shona_support: {
        Args: { p_outcome: string; p_reason: string; p_request: string }
        Returns: undefined
      }
      submit_shona_support: {
        Args: {
          p_concern: string
          p_description: string
          p_images: Json
          p_order: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "staff"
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
      app_role: ["admin", "staff"],
    },
  },
} as const
