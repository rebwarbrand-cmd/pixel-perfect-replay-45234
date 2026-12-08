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
          actor_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: number
          new_data: Json | null
          old_data: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
        }
        Relationships: []
      }
      count_items: {
        Row: {
          accountant_count: number | null
          accountant_notes: string | null
          book_quantity: number
          count_id: string
          difference_reason: string | null
          id: string
          investigation_status: Database["public"]["Enums"]["investigation_status"]
          item_id: string
          manager_count: number | null
          manager_notes: string | null
          storekeeper_count: number | null
          storekeeper_notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accountant_count?: number | null
          accountant_notes?: string | null
          book_quantity: number
          count_id: string
          difference_reason?: string | null
          id?: string
          investigation_status?: Database["public"]["Enums"]["investigation_status"]
          item_id: string
          manager_count?: number | null
          manager_notes?: string | null
          storekeeper_count?: number | null
          storekeeper_notes?: string | null
          updated_at?: string
        }
        Update: {
          accountant_count?: number | null
          accountant_notes?: string | null
          book_quantity?: number
          count_id?: string
          difference_reason?: string | null
          id?: string
          investigation_status?: Database["public"]["Enums"]["investigation_status"]
          item_id?: string
          manager_count?: number | null
          manager_notes?: string | null
          storekeeper_count?: number | null
          storekeeper_notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "count_items_count_id_fkey"
            columns: ["count_id"]
            isOneToOne: false
            referencedRelation: "counts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "count_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      counts: {
        Row: {
          created_at: string
          decided_at: string | null
          id: string
          kind: Database["public"]["Enums"]["count_kind"]
          manager_notes: string | null
          reference: string
          requested_by: string
          review_notes: string | null
          reviewed_at: string | null
          status: Database["public"]["Enums"]["count_status"]
          submitted_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["count_kind"]
          manager_notes?: string | null
          reference: string
          requested_by: string
          review_notes?: string | null
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["count_status"]
          submitted_at?: string | null
          title: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["count_kind"]
          manager_notes?: string | null
          reference?: string
          requested_by?: string
          review_notes?: string | null
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["count_status"]
          submitted_at?: string | null
          title?: string
        }
        Relationships: []
      }
      items: {
        Row: {
          active: boolean
          category: string
          created_at: string
          created_by: string
          current_quantity: number
          id: string
          min_quantity: number
          name: string
          sku: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          created_at?: string
          created_by: string
          current_quantity?: number
          id?: string
          min_quantity?: number
          name: string
          sku: string
          unit: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          created_by?: string
          current_quantity?: number
          id?: string
          min_quantity?: number
          name?: string
          sku?: string
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      movements: {
        Row: {
          after_quantity: number
          before_quantity: number
          created_at: string
          created_by: string
          id: string
          item_id: string
          notes: string | null
          quantity: number
          type: Database["public"]["Enums"]["movement_type"]
        }
        ComputedFields: never
        Insert: {
          after_quantity: number
          before_quantity: number
          created_at?: string
          created_by: string
          id?: string
          item_id: string
          notes?: string | null
          quantity: number
          type: Database["public"]["Enums"]["movement_type"]
        }
        Update: {
          after_quantity?: number
          before_quantity?: number
          created_at?: string
          created_by?: string
          id?: string
          item_id?: string
          notes?: string | null
          quantity?: number
          type?: Database["public"]["Enums"]["movement_type"]
        }
        Relationships: [
          {
            foreignKeyName: "movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          compact_tables: boolean
          created_at: string
          full_name: string
          id: string
          show_help: boolean
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          compact_tables?: boolean
          created_at?: string
          full_name?: string
          id: string
          show_help?: boolean
          username?: string | null
        }
        Update: {
          avatar_path?: string | null
          compact_tables?: boolean
          created_at?: string
          full_name?: string
          id?: string
          show_help?: boolean
          username?: string | null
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
        ComputedFields: never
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      create_count: {
        Args: {
          p_item_ids: string[]
          p_kind: Database["public"]["Enums"]["count_kind"]
          p_title: string
        }
        Returns: string
      }
      create_item: {
        Args: {
          p_category: string
          p_min_quantity: number
          p_name: string
          p_sku: string
          p_unit: string
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_discrepancy: {
        Args: {
          p_count_item_id: string
          p_reason: string
          p_status: Database["public"]["Enums"]["investigation_status"]
        }
        Returns: undefined
      }
      manager_decision: {
        Args: { p_count_id: string; p_decision: string; p_notes: string }
        Returns: undefined
      }
      record_accountant_count: {
        Args: { p_count_item_id: string; p_notes: string; p_quantity: number }
        Returns: undefined
      }
      record_manager_count: {
        Args: { p_count_item_id: string; p_notes: string; p_quantity: number }
        Returns: undefined
      }
      record_movement: {
        Args: {
          p_item_id: string
          p_notes: string
          p_quantity: number
          p_type: Database["public"]["Enums"]["movement_type"]
        }
        Returns: string
      }
      record_storekeeper_count: {
        Args: { p_count_item_id: string; p_notes: string; p_quantity: number }
        Returns: undefined
      }
      remove_user_role: { Args: { p_user_id: string }; Returns: undefined }
      review_count: {
        Args: { p_count_id: string; p_decision: string; p_notes: string }
        Returns: undefined
      }
      submit_count: { Args: { p_count_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "storekeeper" | "accountant" | "manager"
      count_kind: "regular" | "surprise"
      count_status:
        | "pending_storekeeper"
        | "under_review"
        | "pending_manager"
        | "returned"
        | "approved"
        | "rejected"
      investigation_status: "none" | "open" | "resolved"
      movement_type: "in" | "out" | "damaged" | "missing" | "adjustment"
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
      app_role: ["storekeeper", "accountant", "manager"],
      count_kind: ["regular", "surprise"],
      count_status: [
        "pending_storekeeper",
        "under_review",
        "pending_manager",
        "returned",
        "approved",
        "rejected",
      ],
      investigation_status: ["none", "open", "resolved"],
      movement_type: ["in", "out", "damaged", "missing", "adjustment"],
    },
  },
} as const
