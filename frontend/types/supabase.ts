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
      carreras: {
        Row: {
          id: number
          label: string
        }
        Insert: {
          id: number
          label: string
        }
        Update: {
          id?: number
          label?: string
        }
        Relationships: []
      }
      convocatorias_servir: {
        Row: {
          id: string
          servir_id: string | null
          puesto: string | null
          entidad: string | null
          departamento: string | null
          num_convocatoria: string | null
          vacantes: number | null
          remuneracion: string | null
          fecha_inicio: string | null
          fecha_fin: string | null
          experiencia: string | null
          formacion: string | null
          especializacion: string | null
          conocimiento: string | null
          competencias: string | null
          link_convocatoria: string | null
          activo: boolean | null
          carreras: number[] | null
          nivel_estudios_id: number[] | null
          scraped_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          servir_id?: string | null
          puesto?: string | null
          entidad?: string | null
          departamento?: string | null
          num_convocatoria?: string | null
          vacantes?: number | null
          remuneracion?: string | null
          fecha_inicio?: string | null
          fecha_fin?: string | null
          experiencia?: string | null
          formacion?: string | null
          especializacion?: string | null
          conocimiento?: string | null
          competencias?: string | null
          link_convocatoria?: string | null
          activo?: boolean | null
          carreras?: number[] | null
          nivel_estudios_id?: number[] | null
          scraped_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          servir_id?: string | null
          puesto?: string | null
          entidad?: string | null
          departamento?: string | null
          num_convocatoria?: string | null
          vacantes?: number | null
          remuneracion?: string | null
          fecha_inicio?: string | null
          fecha_fin?: string | null
          experiencia?: string | null
          formacion?: string | null
          especializacion?: string | null
          conocimiento?: string | null
          competencias?: string | null
          link_convocatoria?: string | null
          activo?: boolean | null
          carreras?: number[] | null
          nivel_estudios_id?: number[] | null
          scraped_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      convocatorias: {
        Row: {
          cantidad_plazas: number
          created_at: string | null
          estado: string | null
          fecha: string
          id: string
          img: string | null
          salario: string | null
          slug: string
          slug_primary: string
          titulo: string
          ubicacion: string | null
          updated_at: string | null
        }
        Insert: {
          cantidad_plazas: number
          created_at?: string | null
          estado?: string | null
          fecha: string
          id?: string
          img?: string | null
          salario?: string | null
          slug: string
          slug_primary: string
          titulo: string
          ubicacion?: string | null
          updated_at?: string | null
        }
        Update: {
          cantidad_plazas?: number
          created_at?: string | null
          estado?: string | null
          fecha?: string
          id?: string
          img?: string | null
          salario?: string | null
          slug?: string
          slug_primary?: string
          titulo?: string
          ubicacion?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      departamentos: {
        Row: {
          codigo: string
          label: string
        }
        Insert: {
          codigo: string
          label: string
        }
        Update: {
          codigo?: string
          label?: string
        }
        Relationships: []
      }
      detalles: {
        Row: {
          detalle_json: Json
          entidad: string
          finalizacion: string
          hora: string | null
          id: string
          logo_url: string | null
          nombre_proceso: string
          url_short: string
        }
        Insert: {
          detalle_json: Json
          entidad: string
          finalizacion: string
          hora?: string | null
          id?: string
          logo_url?: string | null
          nombre_proceso: string
          url_short: string
        }
        Update: {
          detalle_json?: Json
          entidad?: string
          finalizacion?: string
          hora?: string | null
          id?: string
          logo_url?: string | null
          nombre_proceso?: string
          url_short?: string
        }
        Relationships: []
      }
      detalles_trabajos: {
        Row: {
          created_at: string | null
          fecha_limite: string | null
          id: string
          logo: string | null
          plazos: string | null
          remuneracion: string | null
          requisitos: Json | null
          trabajo_id: string
        }
        Insert: {
          created_at?: string | null
          fecha_limite?: string | null
          id?: string
          logo?: string | null
          plazos?: string | null
          remuneracion?: string | null
          requisitos?: Json | null
          trabajo_id: string
        }
        Update: {
          created_at?: string | null
          fecha_limite?: string | null
          id?: string
          logo?: string | null
          plazos?: string | null
          remuneracion?: string | null
          requisitos?: Json | null
          trabajo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "detalles_trabajos_trabajo_id_fkey"
            columns: ["trabajo_id"]
            isOneToOne: true
            referencedRelation: "trabajos_efrael"
            referencedColumns: ["id"]
          },
        ]
      }
      niveles_estudios: {
        Row: {
          id: number
          label: string
        }
        Insert: {
          id: number
          label: string
        }
        Update: {
          id?: number
          label?: string
        }
        Relationships: []
      }
      payment_attempts: {
        Row: {
          created_at: string
          error_detail: string | null
          id: string
          metodo: string
          moneda: string | null
          monto: number | null
          plan: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          error_detail?: string | null
          id?: string
          metodo: string
          moneda?: string | null
          monto?: number | null
          plan: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_detail?: string | null
          id?: string
          metodo?: string
          moneda?: string | null
          monto?: number | null
          plan?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      procesos: {
        Row: {
          data_adicional: Json
          finalizacion: string | null
          id: string
          slug_convocatoria: string
          url_detalle: string
          url_short: string
        }
        Insert: {
          data_adicional: Json
          finalizacion?: string | null
          id?: string
          slug_convocatoria: string
          url_detalle: string
          url_short: string
        }
        Update: {
          data_adicional?: Json
          finalizacion?: string | null
          id?: string
          slug_convocatoria?: string
          url_detalle?: string
          url_short?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          estado: Database["public"]["Enums"]["subscription_estado"]
          fecha_expiracion: string | null
          fecha_inicio: string | null
          fecha_proximo_cobro: string | null
          id: string
          metodo_pago: string | null
          moneda: string | null
          monto: number | null
          mp_payment_id: string | null
          mp_preference_id: string | null
          mp_subscription_id: string | null
          tipo: Database["public"]["Enums"]["subscription_tipo"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          estado?: Database["public"]["Enums"]["subscription_estado"]
          fecha_expiracion?: string | null
          fecha_inicio?: string | null
          fecha_proximo_cobro?: string | null
          id?: string
          metodo_pago?: string | null
          moneda?: string | null
          monto?: number | null
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          mp_subscription_id?: string | null
          tipo?: Database["public"]["Enums"]["subscription_tipo"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          estado?: Database["public"]["Enums"]["subscription_estado"]
          fecha_expiracion?: string | null
          fecha_inicio?: string | null
          fecha_proximo_cobro?: string | null
          id?: string
          metodo_pago?: string | null
          moneda?: string | null
          monto?: number | null
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          mp_subscription_id?: string | null
          tipo?: Database["public"]["Enums"]["subscription_tipo"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sugerencias: {
        Row: {
          created_at: string
          email: string
          id: string
          mensaje: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          mensaje: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          mensaje?: string
        }
        Relationships: []
      }
      trabajos_efrael: {
        Row: {
          created_at: string | null
          entidad: string
          estado: boolean | null
          fecha_limite: string | null
          id: string
          num_plazas: number | null
          requisito: string | null
          revisado_ai: boolean | null
          sueldo: string | null
          titulo: string
          ubicacion: string | null
          url: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          entidad: string
          estado?: boolean | null
          fecha_limite?: string | null
          id?: string
          num_plazas?: number | null
          requisito?: string | null
          revisado_ai?: boolean | null
          sueldo?: string | null
          titulo: string
          ubicacion?: string | null
          url: string
          user_id?: string
        }
        Update: {
          created_at?: string | null
          entidad?: string
          estado?: boolean | null
          fecha_limite?: string | null
          id?: string
          num_plazas?: number | null
          requisito?: string | null
          revisado_ai?: boolean | null
          sueldo?: string | null
          titulo?: string
          ubicacion?: string | null
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      trabajos_guardados: {
        Row: {
          created_at: string | null
          detalle_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          detalle_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          detalle_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_onboarding: {
        Row: {
          carrera: string[] | null
          created_at: string
          exp_privada: Json | null
          exp_publica: Json | null
          id: string
          nivel_estudios: string[] | null
          resumen: string | null
          ubicacion: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          carrera?: string[] | null
          created_at?: string
          exp_privada?: Json | null
          exp_publica?: Json | null
          id?: string
          nivel_estudios?: string[] | null
          resumen?: string | null
          ubicacion?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          carrera?: string[] | null
          created_at?: string
          exp_privada?: Json | null
          exp_publica?: Json | null
          id?: string
          nivel_estudios?: string[] | null
          resumen?: string | null
          ubicacion?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_convocatorias_servir: {
        Args: Record<string, never>
        Returns: {
          id: string
          servir_id: string | null
          puesto: string | null
          entidad: string | null
          departamento: string | null
          num_convocatoria: string | null
          vacantes: number | null
          remuneracion: string | null
          fecha_inicio: string | null
          fecha_fin: string | null
          experiencia: string | null
          formacion: string | null
          especializacion: string | null
          conocimiento: string | null
          competencias: string | null
          link_convocatoria: string | null
          activo: boolean | null
          scraped_at: string | null
          updated_at: string | null
        }[]
      }
      get_job_by_id: {
        Args: { job_id: string }
        Returns: {
          detalle_id: string
          entidad: string
          fecha_limite: string
          id: string
          logo: string
          remuneracion: string
          requisitos: Json
          titulo: string
        }[]
      }
      get_jobs: {
        Args: never
        Returns: {
          detalle_id: string
          entidad: string
          fecha_limite: string
          id: string
          logo: string
          remuneracion: string
          sueldo: string
          titulo: string
          ubicacion: string
        }[]
      }
    }
    Enums: {
      subscription_estado:
        | "pendiente"
        | "activo"
        | "expirado"
        | "cancelado"
        | "suspendido"
      subscription_tipo: "pago_unico" | "mensual" | "trimestral"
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
      subscription_estado: [
        "pendiente",
        "activo",
        "expirado",
        "cancelado",
        "suspendido",
      ],
      subscription_tipo: ["pago_unico", "mensual", "trimestral"],
    },
  },
} as const
