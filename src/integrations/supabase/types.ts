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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      advertisement_messages: {
        Row: {
          advertisement_id: string
          cafe_id: string
          created_at: string
          duration_days: number
          id: string
          message: string
          offered_amount: number
          updated_at: string
        }
        Insert: {
          advertisement_id: string
          cafe_id: string
          created_at?: string
          duration_days?: number
          id?: string
          message: string
          offered_amount: number
          updated_at?: string
        }
        Update: {
          advertisement_id?: string
          cafe_id?: string
          created_at?: string
          duration_days?: number
          id?: string
          message?: string
          offered_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "advertisement_messages_advertisement_id_fkey"
            columns: ["advertisement_id"]
            isOneToOne: false
            referencedRelation: "advertisements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advertisement_messages_cafe_id_fkey"
            columns: ["cafe_id"]
            isOneToOne: false
            referencedRelation: "cafes"
            referencedColumns: ["id"]
          },
        ]
      }
      advertisement_requests: {
        Row: {
          advertisement_id: string
          cafe_id: string
          cafe_response: string | null
          created_at: string
          duration_days: number
          id: string
          offered_amount: number
          status: string
          updated_at: string
        }
        Insert: {
          advertisement_id: string
          cafe_id: string
          cafe_response?: string | null
          created_at?: string
          duration_days?: number
          id?: string
          offered_amount: number
          status?: string
          updated_at?: string
        }
        Update: {
          advertisement_id?: string
          cafe_id?: string
          cafe_response?: string | null
          created_at?: string
          duration_days?: number
          id?: string
          offered_amount?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_advertisement_requests_advertisement_id"
            columns: ["advertisement_id"]
            isOneToOne: false
            referencedRelation: "advertisements"
            referencedColumns: ["id"]
          },
        ]
      }
      advertisements: {
        Row: {
          advertisement_content: string
          budget_amount: number
          business_contact: string
          business_email: string
          business_name: string
          created_at: string
          id: string
          status: string
          target_cafes: string[] | null
          updated_at: string
        }
        Insert: {
          advertisement_content: string
          budget_amount: number
          business_contact: string
          business_email: string
          business_name: string
          created_at?: string
          id?: string
          status?: string
          target_cafes?: string[] | null
          updated_at?: string
        }
        Update: {
          advertisement_content?: string
          budget_amount?: number
          business_contact?: string
          business_email?: string
          business_name?: string
          created_at?: string
          id?: string
          status?: string
          target_cafes?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      cafes: {
        Row: {
          address: string | null
          allow_payment_choice: boolean | null
          created_at: string
          customer_login_required: boolean | null
          generate_bill_on_order: boolean | null
          id: string
          is_active: boolean | null
          logo: string | null
          multi_chef_mode: boolean | null
          name: string
          otp_enabled: boolean | null
          owner_id: string | null
          razorpay_key: string | null
          razorpay_secret: string | null
          require_online_payment: boolean | null
          show_revenue_publicly: boolean | null
          subscription_plan: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          allow_payment_choice?: boolean | null
          created_at?: string
          customer_login_required?: boolean | null
          generate_bill_on_order?: boolean | null
          id?: string
          is_active?: boolean | null
          logo?: string | null
          multi_chef_mode?: boolean | null
          name: string
          otp_enabled?: boolean | null
          owner_id?: string | null
          razorpay_key?: string | null
          razorpay_secret?: string | null
          require_online_payment?: boolean | null
          show_revenue_publicly?: boolean | null
          subscription_plan?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          allow_payment_choice?: boolean | null
          created_at?: string
          customer_login_required?: boolean | null
          generate_bill_on_order?: boolean | null
          id?: string
          is_active?: boolean | null
          logo?: string | null
          multi_chef_mode?: boolean | null
          name?: string
          otp_enabled?: boolean | null
          owner_id?: string | null
          razorpay_key?: string | null
          razorpay_secret?: string | null
          require_online_payment?: boolean | null
          show_revenue_publicly?: boolean | null
          subscription_plan?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          available: boolean | null
          cafe_id: string
          created_at: string
          description: string | null
          id: string
          image: string | null
          menu_id: string
          name: string
          price: number
          updated_at: string
        }
        Insert: {
          available?: boolean | null
          cafe_id: string
          created_at?: string
          description?: string | null
          id?: string
          image?: string | null
          menu_id: string
          name: string
          price: number
          updated_at?: string
        }
        Update: {
          available?: boolean | null
          cafe_id?: string
          created_at?: string
          description?: string | null
          id?: string
          image?: string | null
          menu_id?: string
          name?: string
          price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_cafe_id_fkey"
            columns: ["cafe_id"]
            isOneToOne: false
            referencedRelation: "cafes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_menu_id_fkey"
            columns: ["menu_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id"]
          },
        ]
      }
      menus: {
        Row: {
          cafe_id: string
          created_at: string
          id: string
          is_active: boolean | null
          logo_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          cafe_id: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          cafe_id?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menus_cafe_id_fkey"
            columns: ["cafe_id"]
            isOneToOne: false
            referencedRelation: "cafes"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          assigned_chef_id: string | null
          cafe_id: string
          created_at: string
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          is_otp_verified: boolean | null
          items: Json
          otp_attempts: number | null
          otp_code: string | null
          otp_sent_at: string | null
          otp_verified_at: string | null
          payment_id: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          special_instructions: string | null
          status: Database["public"]["Enums"]["order_status"]
          table_id: string | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          assigned_chef_id?: string | null
          cafe_id: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          is_otp_verified?: boolean | null
          items: Json
          otp_attempts?: number | null
          otp_code?: string | null
          otp_sent_at?: string | null
          otp_verified_at?: string | null
          payment_id?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          special_instructions?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          table_id?: string | null
          total_amount: number
          updated_at?: string
        }
        Update: {
          assigned_chef_id?: string | null
          cafe_id?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          is_otp_verified?: boolean | null
          items?: Json
          otp_attempts?: number | null
          otp_code?: string | null
          otp_sent_at?: string | null
          otp_verified_at?: string | null
          payment_id?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          special_instructions?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          table_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_assigned_chef_id_fkey"
            columns: ["assigned_chef_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_cafe_id_fkey"
            columns: ["cafe_id"]
            isOneToOne: false
            referencedRelation: "cafes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "orders_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          cafe_id: string | null
          created_at: string
          email: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          cafe_id?: string | null
          created_at?: string
          email: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          cafe_id?: string | null
          created_at?: string
          email?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_cafe_id_fkey"
            columns: ["cafe_id"]
            isOneToOne: false
            referencedRelation: "cafes"
            referencedColumns: ["id"]
          },
        ]
      }
      tables: {
        Row: {
          assigned_chef_id: string | null
          cafe_id: string
          created_at: string
          id: string
          is_active: boolean | null
          label: string
          qr_url: string | null
          updated_at: string
        }
        Insert: {
          assigned_chef_id?: string | null
          cafe_id: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          label: string
          qr_url?: string | null
          updated_at?: string
        }
        Update: {
          assigned_chef_id?: string | null
          cafe_id?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          label?: string
          qr_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tables_assigned_chef_id_fkey"
            columns: ["assigned_chef_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tables_cafe_id_fkey"
            columns: ["cafe_id"]
            isOneToOne: false
            referencedRelation: "cafes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_cafe_id: {
        Args: { user_id: string }
        Returns: string
      }
      get_user_role: {
        Args: { user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
    }
    Enums: {
      app_role: "super_admin" | "cafe_owner" | "staff" | "customer"
      order_status: "received" | "preparing" | "ready" | "served"
      payment_status: "pending" | "completed" | "failed" | "refunded"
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
      app_role: ["super_admin", "cafe_owner", "staff", "customer"],
      order_status: ["received", "preparing", "ready", "served"],
      payment_status: ["pending", "completed", "failed", "refunded"],
    },
  },
} as const
