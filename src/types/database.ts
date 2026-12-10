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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          group_id: string
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          group_id: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          group_id?: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "audit_logs_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_reconciliations: {
        Row: {
          bank_balance: number
          created_at: string
          difference: number | null
          group_id: string
          id: string
          ledger_balance: number
          notes: string | null
          reconciled_by: string
          statement_date: string
          statement_path: string | null
        }
        ComputedFields: never
        Insert: {
          bank_balance: number
          created_at?: string
          difference?: never
          group_id: string
          id?: string
          ledger_balance: number
          notes?: string | null
          reconciled_by: string
          statement_date: string
          statement_path?: string | null
        }
        Update: {
          bank_balance?: number
          created_at?: string
          difference?: never
          group_id?: string
          id?: string
          ledger_balance?: number
          notes?: string | null
          reconciled_by?: string
          statement_date?: string
          statement_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_reconciliations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "bank_reconciliations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_reconciliations_reconciled_by_fkey"
            columns: ["reconciled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contribution_allocations: {
        Row: {
          allocated_amount: number
          allocated_by: string
          contribution_id: string
          created_at: string
          deposit_id: string
          group_id: string
          id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          allocated_amount: number
          allocated_by: string
          contribution_id: string
          created_at?: string
          deposit_id: string
          group_id: string
          id?: string
          member_id: string
        }
        Update: {
          allocated_amount?: number
          allocated_by?: string
          contribution_id?: string
          created_at?: string
          deposit_id?: string
          group_id?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contribution_allocations_allocated_by_fkey"
            columns: ["allocated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contribution_allocations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "contribution_allocations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_alloc_contribution_same_member"
            columns: ["contribution_id", "group_id", "member_id"]
            isOneToOne: false
            referencedRelation: "contribution_summaries"
            referencedColumns: ["id", "group_id", "member_id"]
          },
          {
            foreignKeyName: "fk_alloc_contribution_same_member"
            columns: ["contribution_id", "group_id", "member_id"]
            isOneToOne: false
            referencedRelation: "contributions"
            referencedColumns: ["id", "group_id", "member_id"]
          },
          {
            foreignKeyName: "fk_alloc_deposit_same_member"
            columns: ["deposit_id", "group_id", "member_id"]
            isOneToOne: false
            referencedRelation: "deposit_summaries"
            referencedColumns: ["id", "group_id", "member_id"]
          },
          {
            foreignKeyName: "fk_alloc_deposit_same_member"
            columns: ["deposit_id", "group_id", "member_id"]
            isOneToOne: false
            referencedRelation: "deposits"
            referencedColumns: ["id", "group_id", "member_id"]
          },
        ]
      }
      contributions: {
        Row: {
          created_at: string
          due_date: string
          expected_amount: number
          group_id: string
          id: string
          member_id: string
          period_month: number
          period_year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date: string
          expected_amount?: number
          group_id: string
          id?: string
          member_id: string
          period_month: number
          period_year: number
        }
        Update: {
          created_at?: string
          due_date?: string
          expected_amount?: number
          group_id?: string
          id?: string
          member_id?: string
          period_month?: number
          period_year?: number
        }
        Relationships: [
          {
            foreignKeyName: "contributions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "contributions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_contributions_member_group"
            columns: ["member_id", "group_id"]
            isOneToOne: false
            referencedRelation: "group_members"
            referencedColumns: ["id", "group_id"]
          },
        ]
      }
      deposits: {
        Row: {
          amount: number
          bank_reference: string
          created_at: string
          deposit_date: string
          group_id: string
          id: string
          member_id: string
          normalized_bank_reference: string | null
          note: string | null
          payment_method: string
          rejection_reason: string | null
          requested_allocations: NonNullable<Json>
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_by: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bank_reference: string
          created_at?: string
          deposit_date: string
          group_id: string
          id?: string
          member_id: string
          normalized_bank_reference?: never
          note?: string | null
          payment_method?: string
          rejection_reason?: string | null
          requested_allocations?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_by: string
          updated_at?: string
        }
        Update: {
          amount?: number
          bank_reference?: string
          created_at?: string
          deposit_date?: string
          group_id?: string
          id?: string
          member_id?: string
          normalized_bank_reference?: never
          note?: string | null
          payment_method?: string
          rejection_reason?: string | null
          requested_allocations?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposits_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "deposits_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_deposits_member_group"
            columns: ["member_id", "group_id"]
            isOneToOne: false
            referencedRelation: "group_members"
            referencedColumns: ["id", "group_id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string
          description: string
          expense_date: string
          group_id: string
          id: string
          receipt_path: string | null
          reversal_reason: string | null
          reversed_at: string | null
          reversed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          created_by: string
          description: string
          expense_date: string
          group_id: string
          id?: string
          receipt_path?: string | null
          reversal_reason?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          status?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string
          description?: string
          expense_date?: string
          group_id?: string
          id?: string
          receipt_path?: string | null
          reversal_reason?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "expenses_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_reversed_by_fkey"
            columns: ["reversed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          activated_at: string | null
          committee_role: string
          committee_term_end: string | null
          created_at: string
          group_id: string
          id: string
          invited_at: string
          invited_by: string | null
          joined_month: string
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          committee_role?: string
          committee_term_end?: string | null
          created_at?: string
          group_id: string
          id?: string
          invited_at?: string
          invited_by?: string | null
          joined_month?: string
          role: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string | null
          committee_role?: string
          committee_term_end?: string | null
          created_at?: string
          group_id?: string
          id?: string
          invited_at?: string
          invited_by?: string | null
          joined_month?: string
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          currency: string
          id: string
          monthly_contribution_amount: number
          monthly_due_day: number
          name: string
          slug: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          monthly_contribution_amount?: number
          monthly_due_day?: number
          name: string
          slug: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          monthly_contribution_amount?: number
          monthly_due_day?: number
          name?: string
          slug?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      ledger_entries: {
        Row: {
          amount: number
          created_at: string
          created_by: string
          deposit_id: string | null
          description: string
          direction: string
          effective_date: string
          entry_type: string
          expense_id: string | null
          group_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by: string
          deposit_id?: string | null
          description: string
          direction: string
          effective_date: string
          entry_type: string
          expense_id?: string | null
          group_id: string
          id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string
          deposit_id?: string | null
          description?: string
          direction?: string
          effective_date?: string
          entry_type?: string
          expense_id?: string | null
          group_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_deposit_id_fkey"
            columns: ["deposit_id"]
            isOneToOne: false
            referencedRelation: "deposit_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_deposit_id_fkey"
            columns: ["deposit_id"]
            isOneToOne: false
            referencedRelation: "deposits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "ledger_entries_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body_bn: string
          body_en: string
          created_at: string
          group_id: string
          id: string
          is_read: boolean
          link: string | null
          metadata: NonNullable<Json>
          read_at: string | null
          title_bn: string
          title_en: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body_bn: string
          body_en: string
          created_at?: string
          group_id: string
          id?: string
          is_read?: boolean
          link?: string | null
          metadata?: NonNullable<Json>
          read_at?: string | null
          title_bn: string
          title_en: string
          type?: string
          user_id: string
        }
        Update: {
          body_bn?: string
          body_en?: string
          created_at?: string
          group_id?: string
          id?: string
          is_read?: boolean
          link?: string | null
          metadata?: NonNullable<Json>
          read_at?: string | null
          title_bn?: string
          title_en?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_proofs: {
        Row: {
          bucket_id: string
          created_at: string
          deposit_id: string
          file_size_bytes: number
          group_id: string
          id: string
          mime_type: string
          original_filename: string
          storage_path: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          bucket_id?: string
          created_at?: string
          deposit_id: string
          file_size_bytes: number
          group_id: string
          id?: string
          mime_type: string
          original_filename: string
          storage_path: string
          uploaded_by: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          deposit_id?: string
          file_size_bytes?: number
          group_id?: string
          id?: string
          mime_type?: string
          original_filename?: string
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_proofs_deposit_id_fkey"
            columns: ["deposit_id"]
            isOneToOne: true
            referencedRelation: "deposit_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_proofs_deposit_id_fkey"
            columns: ["deposit_id"]
            isOneToOne: true
            referencedRelation: "deposits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_proofs_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "payment_proofs_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_proofs_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          email: string
          full_name?: string
          id: string
          phone?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      contribution_summaries: {
        Row: {
          approved_allocated_amount: number | null
          created_at: string | null
          derived_status: string | null
          due_date: string | null
          email: string | null
          expected_amount: number | null
          full_name: string | null
          group_id: string | null
          id: string | null
          member_id: string | null
          member_status: string | null
          period_month: number | null
          period_year: number | null
          remaining_amount: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "contributions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "contributions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_contributions_member_group"
            columns: ["member_id", "group_id"]
            isOneToOne: false
            referencedRelation: "group_members"
            referencedColumns: ["id", "group_id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deposit_summaries: {
        Row: {
          allocated_amount: number | null
          amount: number | null
          bank_reference: string | null
          created_at: string | null
          deposit_date: string | null
          group_id: string | null
          has_proof: boolean | null
          id: string | null
          member_email: string | null
          member_id: string | null
          member_name: string | null
          note: string | null
          payment_method: string | null
          rejection_reason: string | null
          requested_allocations: Json | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewed_by_name: string | null
          status: string | null
          submitted_by: string | null
          unallocated_amount: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "deposits_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_financial_summary"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "deposits_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_deposits_member_group"
            columns: ["member_id", "group_id"]
            isOneToOne: false
            referencedRelation: "group_members"
            referencedColumns: ["id", "group_id"]
          },
        ]
      }
      group_financial_summary: {
        Row: {
          active_members_count: number | null
          currency: string | null
          group_id: string | null
          group_name: string | null
          monthly_contribution_amount: number | null
          timezone: string | null
          total_approved_deposits: number | null
          total_posted_expenses: number | null
          verified_balance: number | null
        }
        ComputedFields: never
        Insert: {
          active_members_count?: never
          currency?: string | null
          group_id?: string | null
          group_name?: string | null
          monthly_contribution_amount?: number | null
          timezone?: string | null
          total_approved_deposits?: never
          total_posted_expenses?: never
          verified_balance?: never
        }
        Update: {
          active_members_count?: never
          currency?: string | null
          group_id?: string | null
          group_name?: string | null
          monthly_contribution_amount?: number | null
          timezone?: string | null
          total_approved_deposits?: never
          total_posted_expenses?: never
          verified_balance?: never
        }
        Relationships: []
      }
    }
    Functions: {
      activate_my_membership: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      allocate_approved_deposit: {
        Args: {
          p_amount: number
          p_deposit_id: string
          p_month: number
          p_year: number
        }
        Returns: string
      }
      approve_deposit: {
        Args: { p_allocations?: Json; p_deposit_id: string }
        Returns: string
      }
      dhaka_today: { Args: Record<PropertyKey, never>; Returns: string }
      ensure_contributions_for_period: {
        Args: { p_group_id: string; p_month: number; p_year: number }
        Returns: number
      }
      ensure_member_contribution_row: {
        Args: {
          p_group_id: string
          p_member_id: string
          p_month: number
          p_year: number
        }
        Returns: string
      }
      is_active_group_member: { Args: { p_group_id: string }; Returns: boolean }
      is_group_admin: { Args: { p_group_id: string }; Returns: boolean }
      is_group_member: { Args: { p_group_id: string }; Returns: boolean }
      is_super_admin: { Args: { p_group_id: string }; Returns: boolean }
      last_day_of_month: {
        Args: { p_month: number; p_year: number }
        Returns: string
      }
      log_admin_audit_event: {
        Args: {
          p_action: string
          p_entity_id?: string
          p_entity_type: string
          p_group_id: string
          p_metadata?: Json
        }
        Returns: string
      }
      post_expense: {
        Args: {
          p_amount: number
          p_category: string
          p_description: string
          p_expense_date: string
          p_group_id: string
          p_receipt_path?: string
        }
        Returns: string
      }
      record_bank_reconciliation: {
        Args: {
          p_bank_balance: number | string
          p_group_id: string
          p_notes?: string | null
          p_statement_date: string
          p_statement_path?: string | null
        }
        Returns: string
      }
      restore_group_backup: {
        Args: {
          p_group_id: string
          p_payload: Json
        }
        Returns: Json
      }
      reject_deposit: {
        Args: { p_deposit_id: string; p_reason: string }
        Returns: undefined
      }
      require_active_member_id: {
        Args: { p_group_id: string }
        Returns: string
      }
      require_admin_member_id: { Args: { p_group_id: string }; Returns: string }
      require_super_admin_member_id: {
        Args: { p_group_id: string }
        Returns: string
      }
      reverse_expense: {
        Args: { p_expense_id: string; p_reason: string }
        Returns: string
      }
      shares_group_with_user: {
        Args: { p_target_user_id: string }
        Returns: boolean
      }
      submit_deposit: {
        Args: {
          p_amount: number | string
          p_bank_reference: string
          p_deposit_date: string
          p_file_size_bytes?: number | null
          p_group_id: string
          p_mime_type?: string | null
          p_note: string | null
          p_original_filename?: string | null
          p_payment_method?: string
          p_requested_allocations: Json
          p_storage_path?: string | null
        }
        Returns: string
      }
      submit_deposit_for_member: {
        Args: {
          p_amount: number | string
          p_bank_reference: string
          p_deposit_date: string
          p_group_id: string
          p_note?: string | null
          p_payment_method?: string
          p_target_member_id: string
        }
        Returns: string
      }
      update_committee_role: {
        Args: { p_committee_role: string; p_member_id: string }
        Returns: undefined
      }
      update_group_settings:
        | {
            Args: {
              p_group_id: string
              p_monthly_contribution_amount: number
              p_name: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_group_id: string
              p_monthly_contribution_amount: number
              p_monthly_due_day?: number
              p_name: string
            }
            Returns: undefined
          }
      update_member_role: {
        Args: { p_member_id: string; p_new_role: string }
        Returns: undefined
      }
      update_member_status: {
        Args: { p_member_id: string; p_new_status: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
