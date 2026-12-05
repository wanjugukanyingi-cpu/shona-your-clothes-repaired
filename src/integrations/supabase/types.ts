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
        ComputedFields: never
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
      chat_reports: {
        Row: {
          chat_id: string
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          created_at?: string
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          chat_id?: string
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reports_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "provider_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_tasks: {
        Row: {
          created_at: string
          id: string
          leg: string
          offer_expires_at: string | null
          offer_rider_id: string | null
          offered_riders: string[]
          order_id: string
          order_reference: string | null
          origin_latitude: number
          origin_longitude: number
          rider_id: string | null
          state: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          leg: string
          offer_expires_at?: string | null
          offer_rider_id?: string | null
          offered_riders?: string[]
          order_id: string
          order_reference?: string | null
          origin_latitude: number
          origin_longitude: number
          rider_id?: string | null
          state?: string
        }
        Update: {
          created_at?: string
          id?: string
          leg?: string
          offer_expires_at?: string | null
          offer_rider_id?: string | null
          offered_riders?: string[]
          order_id?: string
          order_reference?: string | null
          origin_latitude?: number
          origin_longitude?: number
          rider_id?: string | null
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_tasks_offer_rider_id_fkey"
            columns: ["offer_rider_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_tasks_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_tasks_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      email_outbox: {
        Row: {
          attempts: number
          created_at: string
          data: NonNullable<Json>
          error: string | null
          event_key: string
          id: string
          provider_message_id: string | null
          recipient: string
          sent_at: string | null
          status: string
          template: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          data?: NonNullable<Json>
          error?: string | null
          event_key: string
          id?: string
          provider_message_id?: string | null
          recipient: string
          sent_at?: string | null
          status?: string
          template: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string
          data?: NonNullable<Json>
          error?: string | null
          event_key?: string
          id?: string
          provider_message_id?: string | null
          recipient?: string
          sent_at?: string | null
          status?: string
          template?: string
          updated_at?: string
          user_id?: string | null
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
        ComputedFields: never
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
        ComputedFields: never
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
      order_activity: {
        Row: {
          actor_id: string | null
          actor_kind: string
          actor_name: string
          created_at: string
          event_key: string
          id: string
          order_id: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_kind: string
          actor_name: string
          created_at?: string
          event_key: string
          id?: string
          order_id: string
          stage: string
        }
        Update: {
          actor_id?: string | null
          actor_kind?: string
          actor_name?: string
          created_at?: string
          event_key?: string
          id?: string
          order_id?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_activity_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_communications: {
        Row: {
          body: string
          created_at: string
          id: string
          order_id: string
          sender_id: string
          sender_name: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id: string
          order_id: string
          sender_id: string
          sender_name: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          order_id?: string
          sender_id?: string
          sender_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_communications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_garments: {
        Row: {
          id: string
          image_path: string
          image_paths: NonNullable<Json>
          issue: string
          location: string
          notes: string
          order_id: string
          repair_brief: Json | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          image_path: string
          image_paths?: NonNullable<Json>
          issue: string
          location?: string
          notes?: string
          order_id: string
          repair_brief?: Json | null
        }
        Update: {
          id?: string
          image_path?: string
          image_paths?: NonNullable<Json>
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
      order_impact: {
        Row: {
          brand: string | null
          garment_value: number | null
          notes: string
          order_id: string
          restored_to_inventory: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          garment_value?: number | null
          notes?: string
          order_id: string
          restored_to_inventory?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          brand?: string | null
          garment_value?: number | null
          notes?: string
          order_id?: string
          restored_to_inventory?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_impact_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_issues: {
        Row: {
          created_at: string
          description: string
          id: string
          kind: string
          order_id: string
          reporter_id: string
          reporter_name: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          state: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id: string
          kind: string
          order_id: string
          reporter_id: string
          reporter_name: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          state?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          kind?: string
          order_id?: string
          reporter_id?: string
          reporter_name?: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_issues_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_number_counter: {
        Row: {
          id: boolean
          last_number: number
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          last_number?: number
        }
        Update: {
          id?: boolean
          last_number?: number
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          delivery_date: string
          delivery_fee: number
          delivery_partner_id: string | null
          delivery_time: string
          fundi_status: string
          id: string
          neighborhood: string | null
          order_reference: string | null
          pickup_address: string | null
          pickup_date: string
          pickup_latitude: number | null
          pickup_longitude: number | null
          pickup_time: string
          repair_cost: number
          requested_tailor: string
          service_type: string
          status: string
          submission_key: string
          tailor_id: string | null
          user_id: string
          workflow_stage: string
          workflow_updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          delivery_date: string
          delivery_fee: number
          delivery_partner_id?: string | null
          delivery_time: string
          fundi_status?: string
          id: string
          neighborhood?: string | null
          order_reference?: string | null
          pickup_address?: string | null
          pickup_date: string
          pickup_latitude?: number | null
          pickup_longitude?: number | null
          pickup_time: string
          repair_cost: number
          requested_tailor: string
          service_type?: string
          status?: string
          submission_key: string
          tailor_id?: string | null
          user_id: string
          workflow_stage?: string
          workflow_updated_at?: string
        }
        Update: {
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          delivery_date?: string
          delivery_fee?: number
          delivery_partner_id?: string | null
          delivery_time?: string
          fundi_status?: string
          id?: string
          neighborhood?: string | null
          order_reference?: string | null
          pickup_address?: string | null
          pickup_date?: string
          pickup_latitude?: number | null
          pickup_longitude?: number | null
          pickup_time?: string
          repair_cost?: number
          requested_tailor?: string
          service_type?: string
          status?: string
          submission_key?: string
          tailor_id?: string | null
          user_id?: string
          workflow_stage?: string
          workflow_updated_at?: string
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
      provider_alerts: {
        Row: {
          chat_id: string | null
          created_at: string
          event_key: string
          id: string
          order_id: string | null
          order_reference: string | null
          seen_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id?: string | null
          created_at?: string
          event_key: string
          id?: string
          order_id?: string | null
          order_reference?: string | null
          seen_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          chat_id?: string | null
          created_at?: string
          event_key?: string
          id?: string
          order_id?: string | null
          order_reference?: string | null
          seen_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_alerts_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "provider_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_alerts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_applications: {
        Row: {
          activation_status: string
          available: boolean
          checks: NonNullable<Json>
          created_at: string
          details: string
          email: string | null
          id: string
          insurance_expires: string | null
          kind: string
          latitude: number | null
          licence_expires: string | null
          location_updated_at: string | null
          longitude: number | null
          name: string
          neighborhood: string | null
          phone: string | null
          reason: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activation_status?: string
          available?: boolean
          checks?: NonNullable<Json>
          created_at?: string
          details?: string
          email?: string | null
          id?: string
          insurance_expires?: string | null
          kind: string
          latitude?: number | null
          licence_expires?: string | null
          location_updated_at?: string | null
          longitude?: number | null
          name: string
          neighborhood?: string | null
          phone?: string | null
          reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          activation_status?: string
          available?: boolean
          checks?: NonNullable<Json>
          created_at?: string
          details?: string
          email?: string | null
          id?: string
          insurance_expires?: string | null
          kind?: string
          latitude?: number | null
          licence_expires?: string | null
          location_updated_at?: string | null
          longitude?: number | null
          name?: string
          neighborhood?: string | null
          phone?: string | null
          reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      provider_audit: {
        Row: {
          acknowledged: boolean
          action: string
          actor_id: string | null
          condition_note: string | null
          created_at: string
          handing_user_id: string | null
          id: string
          order_id: string | null
          provider_id: string | null
          reason: string
          receiver_name: string | null
          receiving_user_id: string | null
          task_id: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged?: boolean
          action: string
          actor_id?: string | null
          condition_note?: string | null
          created_at?: string
          handing_user_id?: string | null
          id?: string
          order_id?: string | null
          provider_id?: string | null
          reason?: string
          receiver_name?: string | null
          receiving_user_id?: string | null
          task_id?: string | null
        }
        Update: {
          acknowledged?: boolean
          action?: string
          actor_id?: string | null
          condition_note?: string | null
          created_at?: string
          handing_user_id?: string | null
          id?: string
          order_id?: string | null
          provider_id?: string | null
          reason?: string
          receiver_name?: string | null
          receiving_user_id?: string | null
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provider_audit_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_audit_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_audit_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "delivery_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_chats: {
        Row: {
          brief: Json | null
          closed_at: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_read_at: string | null
          garment_key: string | null
          id: string
          language: string
          order_id: string | null
          order_reference: string | null
          photo_paths: NonNullable<Json>
          provider_id: string
          provider_read_at: string | null
          task_id: string | null
        }
        ComputedFields: never
        Insert: {
          brief?: Json | null
          closed_at?: string | null
          created_at?: string
          customer_id: string
          customer_name: string
          customer_read_at?: string | null
          garment_key?: string | null
          id?: string
          language?: string
          order_id?: string | null
          order_reference?: string | null
          photo_paths?: NonNullable<Json>
          provider_id: string
          provider_read_at?: string | null
          task_id?: string | null
        }
        Update: {
          brief?: Json | null
          closed_at?: string | null
          created_at?: string
          customer_id?: string
          customer_name?: string
          customer_read_at?: string | null
          garment_key?: string | null
          id?: string
          language?: string
          order_id?: string | null
          order_reference?: string | null
          photo_paths?: NonNullable<Json>
          provider_id?: string
          provider_read_at?: string | null
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_task_fk"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "delivery_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_chats_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_chats_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_email_log: {
        Row: {
          application_id: string
          created_at: string
          error: string | null
          event: string
          id: string
          recipient: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          created_at?: string
          error?: string | null
          event: string
          id?: string
          recipient: string
          status?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          created_at?: string
          error?: string | null
          event?: string
          id?: string
          recipient?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      provider_messages: {
        Row: {
          body: string
          chat_id: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          chat_id: string
          created_at?: string
          id: string
          sender_id: string
        }
        Update: {
          body?: string
          chat_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "provider_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_roles: {
        Row: {
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          user_id: string
        }
        Update: {
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      repair_conversations: {
        Row: {
          ai_block_message: string | null
          ai_block_status: number | null
          brief: Json | null
          garment_key: string
          messages: NonNullable<Json>
          photo_paths: NonNullable<Json>
          reviewed_key: string | null
          tailor_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_block_message?: string | null
          ai_block_status?: number | null
          brief?: Json | null
          garment_key?: string
          messages?: NonNullable<Json>
          photo_paths?: NonNullable<Json>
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
          messages?: NonNullable<Json>
          photo_paths?: NonNullable<Json>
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
          internal: boolean
          outcome: string
          reason: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          internal?: boolean
          outcome: string
          reason: string
          request_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          internal?: boolean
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
          approved_amount: number | null
          completed_at: string | null
          completion_reference: string | null
          concern: string
          created_at: string
          delivery_partner_id: string | null
          description: string
          future_discount: number | null
          has_garment: boolean | null
          id: string
          image_paths: NonNullable<Json>
          order_id: string
          order_reference: string | null
          original_snapshot: Json | null
          reviewer_id: string | null
          status: string
          tailor_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_amount?: number | null
          completed_at?: string | null
          completion_reference?: string | null
          concern: string
          created_at?: string
          delivery_partner_id?: string | null
          description?: string
          future_discount?: number | null
          has_garment?: boolean | null
          id?: string
          image_paths?: NonNullable<Json>
          order_id: string
          order_reference?: string | null
          original_snapshot?: Json | null
          reviewer_id?: string | null
          status?: string
          tailor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_amount?: number | null
          completed_at?: string | null
          completion_reference?: string | null
          concern?: string
          created_at?: string
          delivery_partner_id?: string | null
          description?: string
          future_discount?: number | null
          has_garment?: boolean | null
          id?: string
          image_paths?: NonNullable<Json>
          order_id?: string
          order_reference?: string | null
          original_snapshot?: Json | null
          reviewer_id?: string | null
          status?: string
          tailor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_delivery_partner_id_fkey"
            columns: ["delivery_partner_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_requests_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_requests_tailor_id_fkey"
            columns: ["tailor_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      support_settings: {
        Row: {
          id: boolean
          response_window: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          response_window?: string
          updated_at?: string
        }
        Update: {
          id?: boolean
          response_window?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
        ComputedFields: never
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
      is_shona_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      resolve_shona_support: {
        Args: { p_outcome: string; p_reason: string; p_request: string }
        Returns: undefined
      }
      shona_ack_alert: { Args: { p_id: string }; Returns: undefined }
      shona_admin_customers: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_type: string
          confirmed: boolean
          created_at: string
          email: string
          id: string
          last_order_at: string
          last_sign_in_at: string
          orders: number
          provider: string
          spend: number
        }[]
      }
      shona_answer_offer: {
        Args: { p_accept: boolean; p_task: string }
        Returns: undefined
      }
      shona_apply_provider: { Args: { p_data: Json }; Returns: string }
      shona_chat_access: { Args: { p_id: string }; Returns: boolean }
      shona_claim_emails: {
        Args: { p_limit: number }
        Returns: {
          attempts: number
          created_at: string
          data: NonNullable<Json>
          error: string | null
          event_key: string
          id: string
          provider_message_id: string | null
          recipient: string
          sent_at: string | null
          status: string
          template: string
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "email_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      shona_decide_support: {
        Args: {
          p_action: string
          p_amount?: number
          p_completion?: string
          p_discount?: number
          p_findings?: string
          p_reason: string
          p_request: string
        }
        Returns: undefined
      }
      shona_dispatch_task: { Args: { p_task: string }; Returns: undefined }
      shona_dispatch_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      shona_enqueue_email: {
        Args: {
          p_data: Json
          p_key: string
          p_recipient?: string
          p_template: string
          p_user: string
        }
        Returns: undefined
      }
      shona_enqueue_welcome: { Args: { p_user: string }; Returns: undefined }
      shona_list_fundis: {
        Args: Record<PropertyKey, never>
        Returns: {
          available: boolean
          id: string
          latitude: number
          longitude: number
          name: string
          neighborhood: string
        }[]
      }
      shona_next_order_stage: {
        Args: { p_action: string; p_stage: string }
        Returns: string
      }
      shona_notify_operations: {
        Args: { p_key: string; p_order: string; p_title: string }
        Returns: undefined
      }
      shona_order_operations: {
        Args: { p_internal?: boolean; p_order: string }
        Returns: Json
      }
      shona_order_provider_access: {
        Args: { p_order: string }
        Returns: boolean
      }
      shona_provider_active: { Args: { p_id: string }; Returns: boolean }
      shona_provider_photo_access: {
        Args: { p_path: string }
        Returns: boolean
      }
      shona_provider_progress: {
        Args: { p_action: string; p_order: string }
        Returns: undefined
      }
      shona_read_chat: { Args: { p_chat: string }; Returns: undefined }
      shona_reassign_task: {
        Args: { p_reason: string; p_task: string }
        Returns: undefined
      }
      shona_record_handover: {
        Args: {
          p_action: string
          p_condition: string
          p_confirmation: string
          p_receiver: string
          p_task: string
        }
        Returns: undefined
      }
      shona_report_chat: {
        Args: { p_chat: string; p_reason: string }
        Returns: undefined
      }
      shona_report_order_issue: {
        Args: {
          p_description: string
          p_id: string
          p_kind: string
          p_order: string
        }
        Returns: undefined
      }
      shona_resolve_order_issue: {
        Args: { p_id: string; p_resolution: string }
        Returns: undefined
      }
      shona_review_provider: {
        Args: {
          p_action: string
          p_checks: Json
          p_id: string
          p_insurance?: string
          p_licence?: string
          p_reason: string
        }
        Returns: undefined
      }
      shona_rider_movement: {
        Args: { p_action: string; p_task: string }
        Returns: undefined
      }
      shona_rider_progress: {
        Args: { p_action: string; p_confirmation: string; p_task: string }
        Returns: undefined
      }
      shona_send_message: {
        Args: { p_body: string; p_chat: string; p_id: string }
        Returns: undefined
      }
      shona_send_order_note: {
        Args: { p_body: string; p_id: string; p_order: string }
        Returns: undefined
      }
      shona_set_availability: {
        Args: {
          p_available: boolean
          p_id: string
          p_lat?: number
          p_lng?: number
        }
        Returns: undefined
      }
      shona_staff_read_report: { Args: { p_report: string }; Returns: Json }
      shona_start_enquiry: {
        Args: {
          p_key: string
          p_language: string
          p_name: string
          p_provider: string
          p_share: boolean
        }
        Returns: string
      }
      shona_support_response_window: {
        Args: { p_window: string }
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
      submit_shona_support_case: {
        Args: {
          p_concern: string
          p_description: string
          p_has_garment: boolean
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
