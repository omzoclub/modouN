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
      admin_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          id: number
          target_medicine_id: string | null
          target_user_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          target_medicine_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          target_medicine_id?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      medicines: {
        Row: {
          created_at: string
          distributor: string
          dosage: string
          form: string
          generic_name: string
          id: string
          image_url: string | null
          manufacturer: string
          name: string
          owner_id: string
          presentation: string
          published_at: string | null
          reference: string
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["medicine_status"]
          submitted_at: string | null
          token: string
          updated_at: string
          version: string
        }
        Insert: {
          created_at?: string
          distributor?: string
          dosage?: string
          form?: string
          generic_name?: string
          id?: string
          image_url?: string | null
          manufacturer?: string
          name: string
          owner_id: string
          presentation?: string
          published_at?: string | null
          reference?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["medicine_status"]
          submitted_at?: string | null
          token?: string
          updated_at?: string
          version?: string
        }
        Update: {
          created_at?: string
          distributor?: string
          dosage?: string
          form?: string
          generic_name?: string
          id?: string
          image_url?: string | null
          manufacturer?: string
          name?: string
          owner_id?: string
          presentation?: string
          published_at?: string | null
          reference?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["medicine_status"]
          submitted_at?: string | null
          token?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      notice_versions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          medicine_id: string
          note: string
          snapshot: Json
          version: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          medicine_id: string
          note?: string
          snapshot: Json
          version: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          medicine_id?: string
          note?: string
          snapshot?: Json
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "notice_versions_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          audio_url: string | null
          dose_evening: number | null
          dose_morning: number | null
          dose_noon: number | null
          dose_unit: string
          intake_note: string
          max_per_day: number | null
          min_interval_hours: number | null
          contraindications: string
          created_at: string
          description: string
          id: string
          indications: string
          is_published: boolean
          language: Database["public"]["Enums"]["lang_code"]
          medicine_id: string
          posology: string
          precautions: string
          side_effects: string
          storage: string
          updated_at: string
          usage: string
          video_url: string | null
        }
        Insert: {
          audio_url?: string | null
          dose_evening?: number | null
          dose_morning?: number | null
          dose_noon?: number | null
          dose_unit?: string
          intake_note?: string
          max_per_day?: number | null
          min_interval_hours?: number | null
          contraindications?: string
          created_at?: string
          description?: string
          id?: string
          indications?: string
          is_published?: boolean
          language: Database["public"]["Enums"]["lang_code"]
          medicine_id: string
          posology?: string
          precautions?: string
          side_effects?: string
          storage?: string
          updated_at?: string
          usage?: string
          video_url?: string | null
        }
        Update: {
          audio_url?: string | null
          dose_evening?: number | null
          dose_morning?: number | null
          dose_noon?: number | null
          dose_unit?: string
          intake_note?: string
          max_per_day?: number | null
          min_interval_hours?: number | null
          contraindications?: string
          created_at?: string
          description?: string
          id?: string
          indications?: string
          is_published?: boolean
          language?: Database["public"]["Enums"]["lang_code"]
          medicine_id?: string
          posology?: string
          precautions?: string
          side_effects?: string
          storage?: string
          updated_at?: string
          usage?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notices_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          approved_at: string | null
          approved_by: string | null
          created_at: string
          email: string
          entity_type: string
          full_name: string
          id: string
          job_title: string
          organization: string
          phone: string
          updated_at: string
        }
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          email?: string
          entity_type?: string
          full_name?: string
          id: string
          job_title?: string
          organization?: string
          phone?: string
          updated_at?: string
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          email?: string
          entity_type?: string
          full_name?: string
          id?: string
          job_title?: string
          organization?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      scans: {
        Row: {
          created_at: string
          id: string
          language: Database["public"]["Enums"]["lang_code"] | null
          medicine_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          language?: Database["public"]["Enums"]["lang_code"] | null
          medicine_id: string
        }
        Update: {
          created_at?: string
          id?: string
          language?: Database["public"]["Enums"]["lang_code"] | null
          medicine_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scans_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
        ]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_review_medicine: {
        Args: {
          _decision: string
          _medicine: string
          _note?: string
          _version?: string | null
        }
        Returns: undefined
      }
      admin_set_account_status: {
        Args: {
          _status: Database["public"]["Enums"]["account_status"]
          _target: string
        }
        Returns: undefined
      }
      admin_set_role: {
        Args: {
          _granted: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _target: string
        }
        Returns: undefined
      }
      generate_medicine_token: { Args: never; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      can_manage_accounts: { Args: { _user_id: string }; Returns: boolean }
      can_manage_medicines: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      account_status: "en_attente" | "actif" | "suspendu"
      app_role: "admin" | "laboratoire" | "editeur"
      lang_code: "fr" | "wo" | "en"
      medicine_status: "brouillon" | "soumis" | "publie"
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
      account_status: ["en_attente", "actif", "suspendu"],
      app_role: ["admin", "laboratoire", "editeur"],
      lang_code: ["fr", "wo", "en"],
      medicine_status: ["brouillon", "soumis", "publie"],
    },
  },
} as const
