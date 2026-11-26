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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      advertisements: {
        Row: {
          banner_url: string
          created_at: string
          destination_link: string | null
          details: string | null
          headline: string | null
          id: number
          sort_order: number
          status: string | null
          target_app: string | null
          target_city: string | null
          target_latitude: number | null
          target_longitude: number | null
          target_radius_km: number
        }
        Insert: {
          banner_url: string
          created_at?: string
          destination_link?: string | null
          details?: string | null
          headline?: string | null
          id?: number
          sort_order?: number
          status?: string | null
          target_app?: string | null
          target_city?: string | null
          target_latitude?: number | null
          target_longitude?: number | null
          target_radius_km?: number
        }
        Update: {
          banner_url?: string
          created_at?: string
          destination_link?: string | null
          details?: string | null
          headline?: string | null
          id?: number
          sort_order?: number
          status?: string | null
          target_app?: string | null
          target_city?: string | null
          target_latitude?: number | null
          target_longitude?: number | null
          target_radius_km?: number
        }
        Relationships: []
      }
      bank_details: {
        Row: {
          account_number: string
          bank_name: string
          holder_name: string
          ifsc: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_number: string
          bank_name: string
          holder_name: string
          ifsc: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_number?: string
          bank_name?: string
          holder_name?: string
          ifsc?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcasts: {
        Row: {
          audience: string
          created_at: string
          id: string
          is_active: boolean
          message: string
        }
        Insert: {
          audience?: string
          created_at?: string
          id?: string
          is_active?: boolean
          message: string
        }
        Update: {
          audience?: string
          created_at?: string
          id?: string
          is_active?: boolean
          message?: string
        }
        Relationships: []
      }
      driver_documents: {
        Row: {
          created_at: string
          document_number: string | null
          document_type: Database["public"]["Enums"]["doc_type"]
          driver_id: string
          expiry_date: string | null
          file_url: string | null
          id: string
          rejection_reason: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          document_number?: string | null
          document_type: Database["public"]["Enums"]["doc_type"]
          driver_id: string
          expiry_date?: string | null
          file_url?: string | null
          id?: string
          rejection_reason?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          document_number?: string | null
          document_type?: Database["public"]["Enums"]["doc_type"]
          driver_id?: string
          expiry_date?: string | null
          file_url?: string | null
          id?: string
          rejection_reason?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      driver_profiles: {
        Row: {
          created_at: string
          custom_fields: Json
          duty_status: string
          frozen_until: string | null
          fuel_type: string | null
          ignored_dispatches: number
          is_locked: boolean
          is_verified: boolean
          latitude: number | null
          lock_reason: string | null
          longitude: number | null
          registration_year: number | null
          terms_accepted: boolean
          updated_at: string
          user_id: string
          vehicle_category: string | null
          vehicle_make: string | null
          vehicle_model: string | null
          vehicle_number: string | null
          vehicle_subtype: string | null
        }
        Insert: {
          created_at?: string
          custom_fields?: Json
          duty_status?: string
          frozen_until?: string | null
          fuel_type?: string | null
          ignored_dispatches?: number
          is_locked?: boolean
          is_verified?: boolean
          latitude?: number | null
          lock_reason?: string | null
          longitude?: number | null
          registration_year?: number | null
          terms_accepted?: boolean
          updated_at?: string
          user_id: string
          vehicle_category?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_number?: string | null
          vehicle_subtype?: string | null
        }
        Update: {
          created_at?: string
          custom_fields?: Json
          duty_status?: string
          frozen_until?: string | null
          fuel_type?: string | null
          ignored_dispatches?: number
          is_locked?: boolean
          is_verified?: boolean
          latitude?: number | null
          lock_reason?: string | null
          longitude?: number | null
          registration_year?: number | null
          terms_accepted?: boolean
          updated_at?: string
          user_id?: string
          vehicle_category?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_number?: string | null
          vehicle_subtype?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_upi: {
        Row: {
          updated_at: string
          upi_id: string
          user_id: string
        }
        Insert: {
          updated_at?: string
          upi_id: string
          user_id: string
        }
        Update: {
          updated_at?: string
          upi_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_upi_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          aadhar_url: string | null
          created_at: string
          dl_url: string | null
          dob: string
          driver_photo_url: string | null
          email: string
          emergency_phone: string | null
          first_name: string
          fuel_type: string
          gender: string
          id: string
          insurance_url: string
          is_verified: boolean | null
          last_name: string
          latitude: number | null
          longitude: number | null
          phone: string
          rc_url: string
          status: string | null
          terms_accepted: boolean | null
          vehicle_category: string
          vehicle_make: string
          vehicle_model: string
          vehicle_number: string
          vehicle_photo_url: string | null
        }
        Insert: {
          aadhar_url?: string | null
          created_at?: string
          dl_url?: string | null
          dob: string
          driver_photo_url?: string | null
          email: string
          emergency_phone?: string | null
          first_name: string
          fuel_type: string
          gender: string
          id?: string
          insurance_url: string
          is_verified?: boolean | null
          last_name: string
          latitude?: number | null
          longitude?: number | null
          phone: string
          rc_url: string
          status?: string | null
          terms_accepted?: boolean | null
          vehicle_category: string
          vehicle_make: string
          vehicle_model: string
          vehicle_number: string
          vehicle_photo_url?: string | null
        }
        Update: {
          aadhar_url?: string | null
          created_at?: string
          dl_url?: string | null
          dob?: string
          driver_photo_url?: string | null
          email?: string
          emergency_phone?: string | null
          first_name?: string
          fuel_type?: string
          gender?: string
          id?: string
          insurance_url?: string
          is_verified?: boolean | null
          last_name?: string
          latitude?: number | null
          longitude?: number | null
          phone?: string
          rc_url?: string
          status?: string | null
          terms_accepted?: boolean | null
          vehicle_category?: string
          vehicle_make?: string
          vehicle_model?: string
          vehicle_number?: string
          vehicle_photo_url?: string | null
        }
        Relationships: []
      }
      fare_settings: {
        Row: {
          base_fare: number
          category: string
          commission_pct: number
          label: string
          per_km: number
          updated_at: string
        }
        Insert: {
          base_fare: number
          category: string
          commission_pct?: number
          label: string
          per_km: number
          updated_at?: string
        }
        Update: {
          base_fare?: number
          category?: string
          commission_pct?: number
          label?: string
          per_km?: number
          updated_at?: string
        }
        Relationships: []
      }
      form_field_config: {
        Row: {
          created_at: string
          field_key: string
          field_type: string
          id: string
          is_active: boolean
          is_custom: boolean
          is_required: boolean
          label_en: string
          label_hi: string | null
          options: Json
          sort_order: number
          step: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          field_key: string
          field_type?: string
          id?: string
          is_active?: boolean
          is_custom?: boolean
          is_required?: boolean
          label_en: string
          label_hi?: string | null
          options?: Json
          sort_order?: number
          step?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          field_key?: string
          field_type?: string
          id?: string
          is_active?: boolean
          is_custom?: boolean
          is_required?: boolean
          label_en?: string
          label_hi?: string | null
          options?: Json
          sort_order?: number
          step?: string
          updated_at?: string
        }
        Relationships: []
      }
      ledger: {
        Row: {
          account: string
          amount: number
          created_at: string
          id: string
          kind: string
          note: string | null
          trip_id: string | null
          user_id: string | null
        }
        Insert: {
          account?: string
          amount: number
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          trip_id?: string | null
          user_id?: string | null
        }
        Update: {
          account?: string
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          trip_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ledger_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          dob: string | null
          emergency_phone: string | null
          first_name: string
          gender: string | null
          id: string
          last_name: string
          phone: string
          photo_path: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          dob?: string | null
          emergency_phone?: string | null
          first_name?: string
          gender?: string | null
          id: string
          last_name?: string
          phone: string
          photo_path?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          dob?: string | null
          emergency_phone?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          last_name?: string
          phone?: string
          photo_path?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rides: {
        Row: {
          created_at: string
          customer_id: string | null
          driver_id: string | null
          drop_location: string
          fare: number
          id: string
          otp: string | null
          payment_mode: string | null
          payment_status: string | null
          pickup_location: string
          sos_triggered: boolean | null
          status: string | null
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          driver_id?: string | null
          drop_location: string
          fare: number
          id?: string
          otp?: string | null
          payment_mode?: string | null
          payment_status?: string | null
          pickup_location: string
          sos_triggered?: boolean | null
          status?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          driver_id?: string | null
          drop_location?: string
          fare?: number
          id?: string
          otp?: string | null
          payment_mode?: string | null
          payment_status?: string | null
          pickup_location?: string
          sos_triggered?: boolean | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rides_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rides_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          admin_notes: string | null
          category: string
          created_at: string
          description: string
          id: string
          phone: string
          role: string
          status: string
          subject: string
          updated_at: string
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          admin_notes?: string | null
          category: string
          created_at?: string
          description: string
          id?: string
          phone: string
          role?: string
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          admin_notes?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          phone?: string
          role?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      trip_passes: {
        Row: {
          created_at: string
          driver_id: string
          trip_id: string
        }
        Insert: {
          created_at?: string
          driver_id: string
          trip_id: string
        }
        Update: {
          created_at?: string
          driver_id?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_passes_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_ratings: {
        Row: {
          comment: string | null
          created_at: string
          driver_id: string
          rider_id: string
          stars: number
          trip_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          driver_id: string
          rider_id: string
          stars: number
          trip_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          driver_id?: string
          rider_id?: string
          stars?: number
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_ratings_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: true
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trips: {
        Row: {
          cancel_reason: string | null
          cancelled_by: string | null
          created_at: string
          distance_km: number
          driver_id: string | null
          driver_travelled_km: number
          drop_address: string
          drop_changes: Json
          drop_lat: number | null
          drop_lng: number | null
          fare: number
          id: string
          otp: string
          payment_mode: string
          payment_status: string
          pickup_address: string
          pickup_lat: number | null
          pickup_lng: number | null
          rider_id: string
          sos_at: string | null
          sos_lat: number | null
          sos_lng: number | null
          sos_triggered: boolean
          status: string
          updated_at: string
          vehicle_category: string
        }
        Insert: {
          cancel_reason?: string | null
          cancelled_by?: string | null
          created_at?: string
          distance_km?: number
          driver_id?: string | null
          driver_travelled_km?: number
          drop_address: string
          drop_changes?: Json
          drop_lat?: number | null
          drop_lng?: number | null
          fare: number
          id?: string
          otp?: string
          payment_mode?: string
          payment_status?: string
          pickup_address: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          rider_id: string
          sos_at?: string | null
          sos_lat?: number | null
          sos_lng?: number | null
          sos_triggered?: boolean
          status?: string
          updated_at?: string
          vehicle_category: string
        }
        Update: {
          cancel_reason?: string | null
          cancelled_by?: string | null
          created_at?: string
          distance_km?: number
          driver_id?: string | null
          driver_travelled_km?: number
          drop_address?: string
          drop_changes?: Json
          drop_lat?: number | null
          drop_lng?: number | null
          fare?: number
          id?: string
          otp?: string
          payment_mode?: string
          payment_status?: string
          pickup_address?: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          rider_id?: string
          sos_at?: string | null
          sos_lat?: number | null
          sos_lng?: number | null
          sos_triggered?: boolean
          status?: string
          updated_at?: string
          vehicle_category?: string
        }
        Relationships: [
          {
            foreignKeyName: "trips_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trips_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      user_wallets: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string
          dob: string | null
          email: string
          emergency_phone: string | null
          first_name: string
          gender: string | null
          id: string
          last_name: string
          phone: string
        }
        Insert: {
          created_at?: string
          dob?: string | null
          email: string
          emergency_phone?: string | null
          first_name: string
          gender?: string | null
          id?: string
          last_name: string
          phone: string
        }
        Update: {
          created_at?: string
          dob?: string | null
          email?: string
          emergency_phone?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          last_name?: string
          phone?: string
        }
        Relationships: []
      }
      vehicle_catalog: {
        Row: {
          category: string
          id: string
          make: string
          model: string
          subtype: string
        }
        Insert: {
          category: string
          id?: string
          make: string
          model: string
          subtype: string
        }
        Update: {
          category?: string
          id?: string
          make?: string
          model?: string
          subtype?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          company_commission_earned: number | null
          current_balance: number | null
          driver_id: string | null
          id: string
          today_earnings: number | null
          total_earnings: number | null
          updated_at: string
        }
        Insert: {
          company_commission_earned?: number | null
          current_balance?: number | null
          driver_id?: string | null
          id?: string
          today_earnings?: number | null
          total_earnings?: number | null
          updated_at?: string
        }
        Update: {
          company_commission_earned?: number | null
          current_balance?: number | null
          driver_id?: string | null
          id?: string
          today_earnings?: number | null
          total_earnings?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: true
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_trip: { Args: { _trip_id: string }; Returns: undefined }
      add_change_to_rider_wallet: {
        Args: { _amount: number; _driver_id: string; _trip_id: string }
        Returns: undefined
      }
      admin_topup_wallet: {
        Args: { _admin: string; _amount: number; _phone: string }
        Returns: number
      }
      become_driver: { Args: never; Returns: undefined }
      cancel_my_trip: { Args: { _trip_id: string }; Returns: undefined }
      cancel_trip_with_reason: {
        Args: { _reason: string; _trip_id: string }
        Returns: undefined
      }
      complete_cash_trip: { Args: { _trip_id: string }; Returns: undefined }
      delete_my_account: { Args: never; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_dispatch_trips: {
        Args: never
        Returns: {
          cancel_reason: string | null
          cancelled_by: string | null
          created_at: string
          distance_km: number
          driver_id: string | null
          driver_travelled_km: number
          drop_address: string
          drop_changes: Json
          drop_lat: number | null
          drop_lng: number | null
          fare: number
          id: string
          otp: string
          payment_mode: string
          payment_status: string
          pickup_address: string
          pickup_lat: number | null
          pickup_lng: number | null
          rider_id: string
          sos_at: string | null
          sos_lat: number | null
          sos_lng: number | null
          sos_triggered: boolean
          status: string
          updated_at: string
          vehicle_category: string
        }[]
        SetofOptions: {
          from: "*"
          to: "trips"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      my_driver_rating: { Args: never; Returns: Json }
      pass_trip: { Args: { _trip_id: string }; Returns: undefined }
      rate_trip: {
        Args: { _comment: string; _stars: number; _trip_id: string }
        Returns: undefined
      }
      set_my_duty: {
        Args: { _lat: number; _lng: number; _status: string }
        Returns: undefined
      }
      start_trip: {
        Args: { _code: string; _trip_id: string }
        Returns: undefined
      }
      submit_driver_onboarding: {
        Args: { driver_user_id: string; payload: Json }
        Returns: undefined
      }
      submit_driver_onboarding_internal: {
        Args: { payload: Json }
        Returns: undefined
      }
      trip_driver_location: { Args: { _trip_id: string }; Returns: Json }
      trip_party: { Args: { _trip_id: string }; Returns: Json }
      update_my_location: {
        Args: { _lat: number; _lng: number }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "driver" | "rider"
      doc_type:
        | "Driving License"
        | "RC"
        | "Insurance"
        | "Aadhaar"
        | "PAN"
        | "Fitness"
        | "Permit"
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
      app_role: ["admin", "driver", "rider"],
      doc_type: [
        "Driving License",
        "RC",
        "Insurance",
        "Aadhaar",
        "PAN",
        "Fitness",
        "Permit",
      ],
    },
  },
} as const
