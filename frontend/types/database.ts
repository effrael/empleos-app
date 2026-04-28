// types/database.ts — generado automáticamente por Supabase CLI
export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export type Database = {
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
            }
            profiles: {
                Row: {
                    id: string
                    user_id: string
                    email: string | null
                    full_name: string | null
                    avatar_url: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    email?: string | null
                    full_name?: string | null
                    avatar_url?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    email?: string | null
                    full_name?: string | null
                    avatar_url?: string | null
                    created_at?: string
                    updated_at?: string
                }
            }
            user_onboarding: {
                Row: {
                    id: string
                    user_id: string
                    carrera: string | null
                    nivel_estudios: string | null
                    exp_publica: Json | null
                    exp_privada: Json | null
                    resumen: string | null
                    ubicacion: string[]
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    carrera?: string | null
                    nivel_estudios?: string | null
                    exp_publica?: Json | null
                    exp_privada?: Json | null
                    resumen?: string | null
                    ubicacion?: string[]
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    carrera?: string | null
                    nivel_estudios?: string | null
                    exp_publica?: Json | null
                    exp_privada?: Json | null
                    resumen?: string | null
                    ubicacion?: string[]
                    created_at?: string
                    updated_at?: string
                }
            }
            subscriptions: {
                Row: {
                    id: string
                    user_id: string
                    tipo: string
                    estado: string
                    fecha_inicio: string | null
                    fecha_expiracion: string | null
                    monto: number | null
                    moneda: string | null
                    mp_payment_id: string | null
                    mp_preference_id: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    tipo?: string
                    estado?: string
                    fecha_inicio?: string | null
                    fecha_expiracion?: string | null
                    monto?: number | null
                    moneda?: string | null
                    mp_payment_id?: string | null
                    mp_preference_id?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    tipo?: string
                    estado?: string
                    fecha_inicio?: string | null
                    fecha_expiracion?: string | null
                    monto?: number | null
                    moneda?: string | null
                    mp_payment_id?: string | null
                    mp_preference_id?: string | null
                    created_at?: string
                    updated_at?: string
                }
            }
        }
        Views: {
            [_ in never]: never
        }
        Functions: {
            [_ in never]: never
        }
        Enums: {
            [_ in never]: never
        }
    }
}
