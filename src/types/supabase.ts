export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      app_settings: {
        Row: {
          key: string;
          updated_at: string | null;
          value: string | null;
        };
        Insert: {
          key: string;
          updated_at?: string | null;
          value?: string | null;
        };
        Update: {
          key?: string;
          updated_at?: string | null;
          value?: string | null;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          created_at: string | null;
          email: string | null;
          follow_up_date: string | null;
          id: string;
          message: string | null;
          name: string;
          notes: string | null;
          phone: string | null;
          sheet_synced: boolean | null;
          source: string;
          source_details: Json | null;
          status: string | null;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          email?: string | null;
          follow_up_date?: string | null;
          id?: string;
          message?: string | null;
          name: string;
          notes?: string | null;
          phone?: string | null;
          sheet_synced?: boolean | null;
          source: string;
          source_details?: Json | null;
          status?: string | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          email?: string | null;
          follow_up_date?: string | null;
          id?: string;
          message?: string | null;
          name?: string;
          notes?: string | null;
          phone?: string | null;
          sheet_synced?: boolean | null;
          source?: string;
          source_details?: Json | null;
          status?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
