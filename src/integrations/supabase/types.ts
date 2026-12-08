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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      category_pricing_rules: {
        Row: {
          category: string
          created_at: string
          fixed_profit: number | null
          id: string
          markup_pct: number | null
          min_profit_margin: number | null
          pricing_strategy: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          fixed_profit?: number | null
          id?: string
          markup_pct?: number | null
          min_profit_margin?: number | null
          pricing_strategy?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          fixed_profit?: number | null
          id?: string
          markup_pct?: number | null
          min_profit_margin?: number | null
          pricing_strategy?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_pricing_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_units: {
        Row: {
          created_at: string
          id: string
          name: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_units_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_settlements: {
        Row: {
          actor_id: string
          amount: number
          created_at: string
          customer_id: string
          id: string
          payload: NonNullable<Json>
          payment_method: string
          reference: string | null
          request_id: string
          result: Json | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          amount: number
          created_at?: string
          customer_id: string
          id?: string
          payload: NonNullable<Json>
          payment_method: string
          reference?: string | null
          request_id: string
          result?: Json | null
          tenant_id: string
        }
        Update: {
          actor_id?: string
          amount?: number
          created_at?: string
          customer_id?: string
          id?: string
          payload?: NonNullable<Json>
          payment_method?: string
          reference?: string | null
          request_id?: string
          result?: Json | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_settlements_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          alt_phone: string | null
          city: string | null
          country: string | null
          created_at: string
          credit_limit: number
          date_of_birth: string | null
          district: string | null
          email: string | null
          first_name: string | null
          gender: string | null
          id: string
          last_name: string | null
          lifetime_value: number
          loyalty_points: number
          loyalty_tier: string
          name: string
          notes: string | null
          phone: string | null
          photo_url: string | null
          referral_count: number
          referred_by: string | null
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          alt_phone?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          credit_limit?: number
          date_of_birth?: string | null
          district?: string | null
          email?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          last_name?: string | null
          lifetime_value?: number
          loyalty_points?: number
          loyalty_tier?: string
          name: string
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          referral_count?: number
          referred_by?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          alt_phone?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          credit_limit?: number
          date_of_birth?: string | null
          district?: string | null
          email?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          last_name?: string | null
          lifetime_value?: number
          loyalty_points?: number
          loyalty_tier?: string
          name?: string
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          referral_count?: number
          referred_by?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      goods_received_notes: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          create_payload: Json | null
          create_request_id: string | null
          created_at: string
          created_by: string | null
          delivery_note_ref: string | null
          documents: NonNullable<Json>
          grn_number: string
          id: string
          invoice_ref: string | null
          notes: string | null
          posting_result: Json | null
          posting_version: number | null
          purchase_order_id: string | null
          received_by: string | null
          received_date: string
          reversal_reason: string | null
          reversal_result: Json | null
          reversed_at: string | null
          reversed_by: string | null
          status: string
          supplier_id: string | null
          tenant_id: string
          total_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          create_payload?: Json | null
          create_request_id?: string | null
          created_at?: string
          created_by?: string | null
          delivery_note_ref?: string | null
          documents?: NonNullable<Json>
          grn_number: string
          id?: string
          invoice_ref?: string | null
          notes?: string | null
          posting_result?: Json | null
          posting_version?: number | null
          purchase_order_id?: string | null
          received_by?: string | null
          received_date?: string
          reversal_reason?: string | null
          reversal_result?: Json | null
          reversed_at?: string | null
          reversed_by?: string | null
          status?: string
          supplier_id?: string | null
          tenant_id: string
          total_value?: number
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          create_payload?: Json | null
          create_request_id?: string | null
          created_at?: string
          created_by?: string | null
          delivery_note_ref?: string | null
          documents?: NonNullable<Json>
          grn_number?: string
          id?: string
          invoice_ref?: string | null
          notes?: string | null
          posting_result?: Json | null
          posting_version?: number | null
          purchase_order_id?: string | null
          received_by?: string | null
          received_date?: string
          reversal_reason?: string | null
          reversal_result?: Json | null
          reversed_at?: string | null
          reversed_by?: string | null
          status?: string
          supplier_id?: string | null
          tenant_id?: string
          total_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "goods_received_notes_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goods_received_notes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goods_received_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grn_audit_log: {
        Row: {
          action: string
          created_at: string
          details: NonNullable<Json>
          grn_id: string
          id: string
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: NonNullable<Json>
          grn_id: string
          id?: string
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: NonNullable<Json>
          grn_id?: string
          id?: string
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grn_audit_log_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "goods_received_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grn_items: {
        Row: {
          category: string | null
          created_at: string
          excess_accepted: boolean
          grn_id: string
          id: string
          notes: string | null
          ordered_quantity: number
          previously_received: number
          product_id: string | null
          product_name: string
          purchase_order_item_id: string | null
          received_quantity: number
          total_cost: number
          unit: string | null
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          excess_accepted?: boolean
          grn_id: string
          id?: string
          notes?: string | null
          ordered_quantity?: number
          previously_received?: number
          product_id?: string | null
          product_name: string
          purchase_order_item_id?: string | null
          received_quantity?: number
          total_cost?: number
          unit?: string | null
          unit_cost?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          excess_accepted?: boolean
          grn_id?: string
          id?: string
          notes?: string | null
          ordered_quantity?: number
          previously_received?: number
          product_id?: string | null
          product_name?: string
          purchase_order_item_id?: string | null
          received_quantity?: number
          total_cost?: number
          unit?: string | null
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "grn_items_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "goods_received_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_items_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_adjustment_requests: {
        Row: {
          actor_id: string
          created_at: string
          grn_id: string
          id: string
          proposal: NonNullable<Json>
          reason: string
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          grn_id: string
          id?: string
          proposal: NonNullable<Json>
          reason: string
          status?: string
          tenant_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          grn_id?: string
          id?: string
          proposal?: NonNullable<Json>
          reason?: string
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_adjustment_requests_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "goods_received_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_adjustment_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          kind: string
          metadata: NonNullable<Json>
          new_average_cost: number
          new_stock: number
          operation_id: string
          previous_average_cost: number
          previous_stock: number
          product_id: string
          quantity: number
          reason: string | null
          sequence_id: number
          source_id: string
          tenant_id: string
          value_change: number
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          kind: string
          metadata?: NonNullable<Json>
          new_average_cost: number
          new_stock: number
          operation_id: string
          previous_average_cost: number
          previous_stock: number
          product_id: string
          quantity: number
          reason?: string | null
          sequence_id?: never
          source_id: string
          tenant_id: string
          value_change: number
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          new_average_cost?: number
          new_stock?: number
          operation_id?: string
          previous_average_cost?: number
          previous_stock?: number
          product_id?: string
          quantity?: number
          reason?: string | null
          sequence_id?: never
          source_id?: string
          tenant_id?: string
          value_change?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string
          metadata: Json | null
          tenant_id: string
          title: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message: string
          metadata?: Json | null
          tenant_id: string
          title: string
          type: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string
          metadata?: Json | null
          tenant_id?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      payment_components: {
        Row: {
          amount: number
          created_at: string
          id: string
          payment_id: string
          payment_method: string
          tenant_id: string
          tendered_amount: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          payment_id: string
          payment_method: string
          tenant_id: string
          tendered_amount: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          payment_id?: string
          payment_method?: string
          tenant_id?: string
          tendered_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "payment_components_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_components_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_items: {
        Row: {
          created_at: string
          discount_amount: number | null
          gross_amount: number | null
          id: string
          payment_id: string
          price: number
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_amount?: number | null
          gross_amount?: number | null
          id?: string
          payment_id: string
          price: number
          product_id?: string | null
          product_name: string
          quantity?: number
          total_price: number
        }
        Update: {
          created_at?: string
          discount_amount?: number | null
          gross_amount?: number | null
          id?: string
          payment_id?: string
          price?: number
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "payment_items_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          amount_received: number | null
          change_amount: number | null
          created_at: string
          customer_assignment_history: Json | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          notes: string | null
          payment_date: string
          payment_method: string
          payment_status: string
          posted_version: number | null
          recording_payload: Json | null
          recording_request_id: string | null
          reference_number: string | null
          sale_id: string | null
          tenant_id: string
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_received?: number | null
          change_amount?: number | null
          created_at?: string
          customer_assignment_history?: Json | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          notes?: string | null
          payment_date?: string
          payment_method: string
          payment_status?: string
          posted_version?: number | null
          recording_payload?: Json | null
          recording_request_id?: string | null
          reference_number?: string | null
          sale_id?: string | null
          tenant_id: string
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          amount_received?: number | null
          change_amount?: number | null
          created_at?: string
          customer_assignment_history?: Json | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          notes?: string | null
          payment_date?: string
          payment_method?: string
          payment_status?: string
          posted_version?: number | null
          recording_payload?: Json | null
          recording_request_id?: string | null
          reference_number?: string | null
          sale_id?: string | null
          tenant_id?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale_account_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      product_purchase_history: {
        Row: {
          created_at: string
          grn_id: string | null
          id: string
          new_average_cost: number
          new_stock: number
          previous_average_cost: number
          previous_stock: number
          product_id: string
          purchase_order_id: string | null
          quantity: number
          received_at: string
          supplier_id: string | null
          tenant_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grn_id?: string | null
          id?: string
          new_average_cost?: number
          new_stock?: number
          previous_average_cost?: number
          previous_stock?: number
          product_id: string
          purchase_order_id?: string | null
          quantity: number
          received_at?: string
          supplier_id?: string | null
          tenant_id: string
          unit_cost: number
        }
        Update: {
          created_at?: string
          grn_id?: string | null
          id?: string
          new_average_cost?: number
          new_stock?: number
          previous_average_cost?: number
          previous_stock?: number
          product_id?: string
          purchase_order_id?: string | null
          quantity?: number
          received_at?: string
          supplier_id?: string | null
          tenant_id?: string
          unit_cost?: number
        }
        Relationships: []
      }
      products: {
        Row: {
          average_cost: number
          barcode: string | null
          buying_price: number
          category: string | null
          created_at: string
          description: string | null
          fixed_profit: number | null
          id: string
          image_url: string | null
          last_price_review_at: string | null
          last_purchase_date: string | null
          last_purchase_price: number | null
          last_suggested_price: number | null
          low_stock_threshold: number
          markup_pct: number | null
          name: string
          preferred_supplier_id: string | null
          pricing_strategy: string | null
          product_code: string | null
          selling_price: number
          stock: number
          suggested_selling_price: number | null
          supplier_product_code: string | null
          target_profit_margin: number | null
          tenant_id: string
          unit: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          average_cost?: number
          barcode?: string | null
          buying_price: number
          category?: string | null
          created_at?: string
          description?: string | null
          fixed_profit?: number | null
          id?: string
          image_url?: string | null
          last_price_review_at?: string | null
          last_purchase_date?: string | null
          last_purchase_price?: number | null
          last_suggested_price?: number | null
          low_stock_threshold?: number
          markup_pct?: number | null
          name: string
          preferred_supplier_id?: string | null
          pricing_strategy?: string | null
          product_code?: string | null
          selling_price?: number
          stock?: number
          suggested_selling_price?: number | null
          supplier_product_code?: string | null
          target_profit_margin?: number | null
          tenant_id: string
          unit?: string | null
          updated_at?: string
        }
        Update: {
          average_cost?: number
          barcode?: string | null
          buying_price?: number
          category?: string | null
          created_at?: string
          description?: string | null
          fixed_profit?: number | null
          id?: string
          image_url?: string | null
          last_price_review_at?: string | null
          last_purchase_date?: string | null
          last_purchase_price?: number | null
          last_suggested_price?: number | null
          low_stock_threshold?: number
          markup_pct?: number | null
          name?: string
          preferred_supplier_id?: string | null
          pricing_strategy?: string | null
          product_code?: string | null
          selling_price?: number
          stock?: number
          suggested_selling_price?: number | null
          supplier_product_code?: string | null
          target_profit_margin?: number | null
          tenant_id?: string
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_preferred_supplier_id_fkey"
            columns: ["preferred_supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          id: string
          is_active: boolean
          tenant_id: string
          times_used: number
          updated_at: string
          usage_limit: number | null
          valid_from: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_type: string
          discount_value: number
          id?: string
          is_active?: boolean
          tenant_id: string
          times_used?: number
          updated_at?: string
          usage_limit?: number | null
          valid_from?: string
          valid_until?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          tenant_id?: string
          times_used?: number
          updated_at?: string
          usage_limit?: number | null
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: []
      }
      promotion_redemptions: {
        Row: {
          customer_id: string | null
          discount_amount: number
          id: string
          promotion_id: string
          redeemed_at: string
          tenant_id: string
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          customer_id?: string | null
          discount_amount?: number
          id?: string
          promotion_id: string
          redeemed_at?: string
          tenant_id: string
          transaction_id?: string | null
        }
        Update: {
          customer_id?: string | null
          discount_amount?: number
          id?: string
          promotion_id?: string
          redeemed_at?: string
          tenant_id?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promotion_redemptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_redemptions_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_redemptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_redemptions_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          ai_reasoning: string | null
          created_at: string
          created_by: string | null
          current_redemptions: number
          description: string | null
          discount_type: string
          discount_value: number
          end_time: string | null
          id: string
          max_redemptions: number | null
          metadata: Json | null
          name: string
          promo_code: string | null
          start_time: string
          status: Database["public"]["Enums"]["promotion_status"]
          target_customers: Json | null
          target_products: Json | null
          tenant_id: string
          trigger_type: string | null
          type: Database["public"]["Enums"]["promotion_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_reasoning?: string | null
          created_at?: string
          created_by?: string | null
          current_redemptions?: number
          description?: string | null
          discount_type?: string
          discount_value?: number
          end_time?: string | null
          id?: string
          max_redemptions?: number | null
          metadata?: Json | null
          name: string
          promo_code?: string | null
          start_time?: string
          status?: Database["public"]["Enums"]["promotion_status"]
          target_customers?: Json | null
          target_products?: Json | null
          tenant_id: string
          trigger_type?: string | null
          type?: Database["public"]["Enums"]["promotion_type"]
          updated_at?: string
        }
        Update: {
          ai_reasoning?: string | null
          created_at?: string
          created_by?: string | null
          current_redemptions?: number
          description?: string | null
          discount_type?: string
          discount_value?: number
          end_time?: string | null
          id?: string
          max_redemptions?: number | null
          metadata?: Json | null
          name?: string
          promo_code?: string | null
          start_time?: string
          status?: Database["public"]["Enums"]["promotion_status"]
          target_customers?: Json | null
          target_products?: Json | null
          tenant_id?: string
          trigger_type?: string | null
          type?: Database["public"]["Enums"]["promotion_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_events: {
        Row: {
          channel: string | null
          created_at: string
          detail: string | null
          event_type: string
          id: string
          purchase_order_id: string
          status: string | null
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          detail?: string | null
          event_type: string
          id?: string
          purchase_order_id: string
          status?: string | null
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          channel?: string | null
          created_at?: string
          detail?: string | null
          event_type?: string
          id?: string
          purchase_order_id?: string
          status?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_events_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_items: {
        Row: {
          category: string | null
          created_at: string
          id: string
          is_custom_item: boolean
          product_id: string | null
          product_name: string
          purchase_order_id: string
          quantity: number
          supplier_product_id: string | null
          total_cost: number
          unit: string | null
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          is_custom_item?: boolean
          product_id?: string | null
          product_name: string
          purchase_order_id: string
          quantity?: number
          supplier_product_id?: string | null
          total_cost?: number
          unit?: string | null
          unit_cost?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          is_custom_item?: boolean
          product_id?: string | null
          product_name?: string
          purchase_order_id?: string
          quantity?: number
          supplier_product_id?: string | null
          total_cost?: number
          unit?: string | null
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_supplier_product_id_fkey"
            columns: ["supplier_product_id"]
            isOneToOne: false
            referencedRelation: "supplier_products"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          amount_paid: number
          approved_at: string | null
          created_at: string
          created_by: string | null
          email_error: string | null
          email_sent_at: string | null
          email_status: string | null
          id: string
          notes: string | null
          ordered_at: string
          po_number: string
          received_at: string | null
          status: string
          supplier_id: string | null
          tenant_id: string
          total_amount: number
          updated_at: string
          whatsapp_error: string | null
          whatsapp_message_id: string | null
          whatsapp_sent_at: string | null
          whatsapp_status: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          approved_at?: string | null
          created_at?: string
          created_by?: string | null
          email_error?: string | null
          email_sent_at?: string | null
          email_status?: string | null
          id?: string
          notes?: string | null
          ordered_at?: string
          po_number: string
          received_at?: string | null
          status?: string
          supplier_id?: string | null
          tenant_id: string
          total_amount?: number
          updated_at?: string
          whatsapp_error?: string | null
          whatsapp_message_id?: string | null
          whatsapp_sent_at?: string | null
          whatsapp_status?: string | null
        }
        Update: {
          amount_paid?: number
          approved_at?: string | null
          created_at?: string
          created_by?: string | null
          email_error?: string | null
          email_sent_at?: string | null
          email_status?: string | null
          id?: string
          notes?: string | null
          ordered_at?: string
          po_number?: string
          received_at?: string | null
          status?: string
          supplier_id?: string | null
          tenant_id?: string
          total_amount?: number
          updated_at?: string
          whatsapp_error?: string | null
          whatsapp_message_id?: string | null
          whatsapp_sent_at?: string | null
          whatsapp_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_customer_assignments: {
        Row: {
          actor_id: string
          created_at: string
          customer_id: string | null
          id: string
          previous_customer_id: string | null
          sale_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          customer_id?: string | null
          id?: string
          previous_customer_id?: string | null
          sale_id: string
          tenant_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          customer_id?: string | null
          id?: string
          previous_customer_id?: string | null
          sale_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_customer_assignments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale_account_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_customer_assignments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_customer_assignments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_refund_items: {
        Row: {
          cost_restored: number
          created_at: string
          credit_amount: number
          id: string
          product_id: string | null
          product_name: string
          quantity: number
          refund_id: string
          restocked: boolean
          tenant_id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          cost_restored?: number
          created_at?: string
          credit_amount: number
          id?: string
          product_id?: string | null
          product_name: string
          quantity: number
          refund_id: string
          restocked: boolean
          tenant_id: string
          transaction_id: string
        }
        Update: {
          cost_restored?: number
          created_at?: string
          credit_amount?: number
          id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          refund_id?: string
          restocked?: boolean
          tenant_id?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_refund_items_refund_id_fkey"
            columns: ["refund_id"]
            isOneToOne: false
            referencedRelation: "sale_refunds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_refund_items_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_refunds: {
        Row: {
          actor_id: string
          created_at: string
          credit_amount: number
          customer_id: string | null
          id: string
          payload: NonNullable<Json>
          payment_method: string
          payout_amount: number
          profit_change: number
          reason: string
          request_id: string
          result: Json | null
          sale_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          credit_amount?: number
          customer_id?: string | null
          id?: string
          payload: NonNullable<Json>
          payment_method: string
          payout_amount?: number
          profit_change?: number
          reason: string
          request_id: string
          result?: Json | null
          sale_id: string
          tenant_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          credit_amount?: number
          customer_id?: string | null
          id?: string
          payload?: NonNullable<Json>
          payment_method?: string
          payout_amount?: number
          profit_change?: number
          reason?: string
          request_id?: string
          result?: Json | null
          sale_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_refunds_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale_account_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_refunds_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          checkout_payload: Json | null
          checkout_request_id: string | null
          checkout_result: Json | null
          created_at: string
          created_by: string
          customer_id: string | null
          customer_name: string | null
          discount_amount: number
          id: string
          invoice_number: string | null
          payment_method: string
          posted_version: number | null
          profit: number
          subtotal: number
          tenant_id: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checkout_payload?: Json | null
          checkout_request_id?: string | null
          checkout_result?: Json | null
          created_at?: string
          created_by: string
          customer_id?: string | null
          customer_name?: string | null
          discount_amount?: number
          id?: string
          invoice_number?: string | null
          payment_method: string
          posted_version?: number | null
          profit?: number
          subtotal?: number
          tenant_id: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          checkout_payload?: Json | null
          checkout_request_id?: string | null
          checkout_result?: Json | null
          created_at?: string
          created_by?: string
          customer_id?: string | null
          customer_name?: string | null
          discount_amount?: number
          id?: string
          invoice_number?: string | null
          payment_method?: string
          posted_version?: number | null
          profit?: number
          subtotal?: number
          tenant_id?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      settlement_allocations: {
        Row: {
          amount: number
          created_at: string
          id: string
          sale_id: string
          settlement_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          sale_id: string
          settlement_id: string
          tenant_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          sale_id?: string
          settlement_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlement_allocations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale_account_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlement_allocations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlement_allocations_settlement_id_fkey"
            columns: ["settlement_id"]
            isOneToOne: false
            referencedRelation: "customer_settlements"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_access_events: {
        Row: {
          active: boolean
          actor_id: string
          created_at: string
          id: string
          invitation_id: string | null
          previous_tenant_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active: boolean
          actor_id: string
          created_at?: string
          id?: string
          invitation_id?: string | null
          previous_tenant_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          actor_id?: string
          created_at?: string
          id?: string
          invitation_id?: string | null
          previous_tenant_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string
          user_id?: string
        }
        Relationships: []
      }
      shop_access_overrides: {
        Row: {
          active: boolean
          changed_at: string
          changed_by: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          changed_at?: string
          changed_by: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          changed_at?: string
          changed_by?: string
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string
          user_id?: string
        }
        Relationships: []
      }
      stock_adjustments: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          new_cost: number
          new_stock: number
          payload: NonNullable<Json>
          previous_cost: number
          previous_stock: number
          product_id: string
          reason: string
          request_id: string
          result: Json | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          new_cost: number
          new_stock: number
          payload: NonNullable<Json>
          previous_cost: number
          previous_stock: number
          product_id: string
          reason: string
          request_id: string
          result?: Json | null
          tenant_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          new_cost?: number
          new_stock?: number
          payload?: NonNullable<Json>
          previous_cost?: number
          previous_stock?: number
          product_id?: string
          reason?: string
          request_id?: string
          result?: Json | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_adjustments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_documents: {
        Row: {
          created_at: string
          doc_type: string | null
          file_name: string
          file_path: string
          id: string
          supplier_id: string
          tenant_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc_type?: string | null
          file_name: string
          file_path: string
          id?: string
          supplier_id: string
          tenant_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          doc_type?: string | null
          file_name?: string
          file_path?: string
          id?: string
          supplier_id?: string
          tenant_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_documents_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          paid_at: string
          payment_method: string | null
          purchase_order_id: string | null
          reference_number: string | null
          supplier_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          paid_at?: string
          payment_method?: string | null
          purchase_order_id?: string | null
          reference_number?: string | null
          supplier_id: string
          tenant_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          paid_at?: string
          payment_method?: string | null
          purchase_order_id?: string | null
          reference_number?: string | null
          supplier_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_payments_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_products: {
        Row: {
          available_qty: number | null
          brand: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          min_order_qty: number | null
          name: string
          product_id: string | null
          sku: string | null
          status: string
          supplier_id: string
          tenant_id: string
          unit: string
          unit_cost: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_qty?: number | null
          brand?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          min_order_qty?: number | null
          name: string
          product_id?: string | null
          sku?: string | null
          status?: string
          supplier_id: string
          tenant_id: string
          unit?: string
          unit_cost: number
          updated_at?: string
        }
        Update: {
          available_qty?: number | null
          brand?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          min_order_qty?: number | null
          name?: string
          product_id?: string | null
          sku?: string | null
          status?: string
          supplier_id?: string
          tenant_id?: string
          unit?: string
          unit_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          alt_phone: string | null
          business_reg_number: string | null
          city: string | null
          company_name: string | null
          contact_person: string | null
          country: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          products_supplied: string | null
          status: string
          supplied_items: NonNullable<Json>
          tax_number: string | null
          tenant_id: string
          updated_at: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          alt_phone?: string | null
          business_reg_number?: string | null
          city?: string | null
          company_name?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          products_supplied?: string | null
          status?: string
          supplied_items?: NonNullable<Json>
          tax_number?: string | null
          tenant_id: string
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          address?: string | null
          alt_phone?: string | null
          business_reg_number?: string | null
          city?: string | null
          company_name?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          products_supplied?: string | null
          status?: string
          supplied_items?: NonNullable<Json>
          tax_number?: string | null
          tenant_id?: string
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      team_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string
          role: Database["public"]["Enums"]["app_role"]
          status: string
          tenant_id: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          tenant_id: string
          token?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          tenant_id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_invitations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          address: string | null
          created_at: string
          default_fixed_profit: number
          default_markup_pct: number
          default_pricing_strategy: string
          email: string | null
          enable_below_cost_warnings: boolean
          enable_low_margin_alerts: boolean
          enable_price_advisor: boolean
          id: string
          logo_url: string | null
          min_profit_margin: number
          name: string
          phone: string | null
          price_rounding: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          default_fixed_profit?: number
          default_markup_pct?: number
          default_pricing_strategy?: string
          email?: string | null
          enable_below_cost_warnings?: boolean
          enable_low_margin_alerts?: boolean
          enable_price_advisor?: boolean
          id?: string
          logo_url?: string | null
          min_profit_margin?: number
          name: string
          phone?: string | null
          price_rounding?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          default_fixed_profit?: number
          default_markup_pct?: number
          default_pricing_strategy?: string
          email?: string | null
          enable_below_cost_warnings?: boolean
          enable_low_margin_alerts?: boolean
          enable_price_advisor?: boolean
          id?: string
          logo_url?: string | null
          min_profit_margin?: number
          name?: string
          phone?: string | null
          price_rounding?: number
          updated_at?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          average_cost_at_sale: number | null
          created_at: string
          created_by: string
          customer_id: string | null
          discount_amount: number | null
          discount_type: string | null
          discount_value: number | null
          id: string
          payment_method: string
          product_id: string | null
          product_name: string
          profit: number
          promo_code: string | null
          quantity: number
          sale_id: string | null
          tenant_id: string
          total_amount: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          average_cost_at_sale?: number | null
          created_at?: string
          created_by: string
          customer_id?: string | null
          discount_amount?: number | null
          discount_type?: string | null
          discount_value?: number | null
          id?: string
          payment_method: string
          product_id?: string | null
          product_name: string
          profit: number
          promo_code?: string | null
          quantity: number
          sale_id?: string | null
          tenant_id: string
          total_amount: number
          unit_price: number
        }
        Update: {
          average_cost_at_sale?: number | null
          created_at?: string
          created_by?: string
          customer_id?: string | null
          discount_amount?: number | null
          discount_type?: string | null
          discount_value?: number | null
          id?: string
          payment_method?: string
          product_id?: string | null
          product_name?: string
          profit?: number
          promo_code?: string | null
          quantity?: number
          sale_id?: string | null
          tenant_id?: string
          total_amount?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale_account_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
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
      voice_sale_logs: {
        Row: {
          action_type: string
          created_at: string
          details: Json | null
          discount_type: string | null
          discount_value: number | null
          id: string
          new_price: number | null
          original_price: number | null
          product_id: string | null
          product_name: string | null
          quantity: number | null
          tenant_id: string
          transcript: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          details?: Json | null
          discount_type?: string | null
          discount_value?: number | null
          id?: string
          new_price?: number | null
          original_price?: number | null
          product_id?: string | null
          product_name?: string | null
          quantity?: number | null
          tenant_id: string
          transcript: string
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          details?: Json | null
          discount_type?: string | null
          discount_value?: number | null
          id?: string
          new_price?: number | null
          original_price?: number | null
          product_id?: string | null
          product_name?: string | null
          quantity?: number | null
          tenant_id?: string
          transcript?: string
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_conversations: {
        Row: {
          assigned_to: string | null
          created_at: string
          customer_id: string | null
          display_name: string | null
          greeted_at: string | null
          id: string
          is_archived: boolean
          is_blocked: boolean
          is_pinned: boolean
          labels: NonNullable<Json>
          last_auto_reply_at: string | null
          last_message_at: string
          last_message_direction: string
          last_message_preview: string | null
          phone: string
          tenant_id: string
          unread_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          customer_id?: string | null
          display_name?: string | null
          greeted_at?: string | null
          id?: string
          is_archived?: boolean
          is_blocked?: boolean
          is_pinned?: boolean
          labels?: NonNullable<Json>
          last_auto_reply_at?: string | null
          last_message_at?: string
          last_message_direction?: string
          last_message_preview?: string | null
          phone: string
          tenant_id: string
          unread_count?: number
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          customer_id?: string | null
          display_name?: string | null
          greeted_at?: string | null
          id?: string
          is_archived?: boolean
          is_blocked?: boolean
          is_pinned?: boolean
          labels?: NonNullable<Json>
          last_auto_reply_at?: string | null
          last_message_at?: string
          last_message_direction?: string
          last_message_preview?: string | null
          phone?: string
          tenant_id?: string
          unread_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          body: string | null
          conversation_id: string | null
          created_at: string
          customer_id: string | null
          deleted_at: string | null
          delivered_at: string | null
          direction: string
          edited_at: string | null
          error_code: string | null
          error_message: string | null
          failed_at: string | null
          graph_http_status: number | null
          graph_response_json: Json | null
          id: string
          is_deleted: boolean
          is_starred: boolean
          media_filename: string | null
          media_id: string | null
          media_kind: string | null
          media_mime: string | null
          media_url: string | null
          message_type: string
          meta_error_code: string | null
          meta_error_message: string | null
          meta_message_id: string | null
          payload: Json | null
          provider: string
          provider_message_id: string | null
          read_at: string | null
          recipient_phone: string
          related_payment_id: string | null
          related_promotion_id: string | null
          related_sale_id: string | null
          retried_at: string | null
          retries: number
          retry_of_message_id: string | null
          sent_at: string | null
          sent_by: string | null
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          conversation_id?: string | null
          created_at?: string
          customer_id?: string | null
          deleted_at?: string | null
          delivered_at?: string | null
          direction?: string
          edited_at?: string | null
          error_code?: string | null
          error_message?: string | null
          failed_at?: string | null
          graph_http_status?: number | null
          graph_response_json?: Json | null
          id?: string
          is_deleted?: boolean
          is_starred?: boolean
          media_filename?: string | null
          media_id?: string | null
          media_kind?: string | null
          media_mime?: string | null
          media_url?: string | null
          message_type?: string
          meta_error_code?: string | null
          meta_error_message?: string | null
          meta_message_id?: string | null
          payload?: Json | null
          provider?: string
          provider_message_id?: string | null
          read_at?: string | null
          recipient_phone: string
          related_payment_id?: string | null
          related_promotion_id?: string | null
          related_sale_id?: string | null
          retried_at?: string | null
          retries?: number
          retry_of_message_id?: string | null
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          conversation_id?: string | null
          created_at?: string
          customer_id?: string | null
          deleted_at?: string | null
          delivered_at?: string | null
          direction?: string
          edited_at?: string | null
          error_code?: string | null
          error_message?: string | null
          failed_at?: string | null
          graph_http_status?: number | null
          graph_response_json?: Json | null
          id?: string
          is_deleted?: boolean
          is_starred?: boolean
          media_filename?: string | null
          media_id?: string | null
          media_kind?: string | null
          media_mime?: string | null
          media_url?: string | null
          message_type?: string
          meta_error_code?: string | null
          meta_error_message?: string | null
          meta_message_id?: string | null
          payload?: Json | null
          provider?: string
          provider_message_id?: string | null
          read_at?: string | null
          recipient_phone?: string
          related_payment_id?: string | null
          related_promotion_id?: string | null
          related_sale_id?: string | null
          retried_at?: string | null
          retries?: number
          retry_of_message_id?: string | null
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_related_payment_id_fkey"
            columns: ["related_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_related_sale_id_fkey"
            columns: ["related_sale_id"]
            isOneToOne: false
            referencedRelation: "sale_account_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_related_sale_id_fkey"
            columns: ["related_sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_retry_of_message_id_fkey"
            columns: ["retry_of_message_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_notes: {
        Row: {
          author_id: string | null
          body: string
          conversation_id: string
          created_at: string
          id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          tenant_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_notes_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_quick_replies: {
        Row: {
          body: string
          created_at: string
          id: string
          shortcut: string
          tenant_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          shortcut: string
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          shortcut?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_quick_replies_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_settings: {
        Row: {
          access_token: string | null
          account_sid: string | null
          api_version: string
          app_secret: string | null
          auth_token: string | null
          auto_create_customers: boolean
          away_enabled: boolean
          away_message: string | null
          business_account_id: string | null
          business_close_time: string
          business_name: string | null
          business_open_time: string
          closed_days: NonNullable<Json>
          created_at: string
          default_format: string
          from_number: string | null
          greeting_enabled: boolean
          greeting_message: string | null
          holiday_enabled: boolean
          holiday_message: string | null
          id: string
          instant_reply_enabled: boolean
          instant_reply_message: string | null
          is_enabled: boolean
          last_test_at: string | null
          last_test_error: string | null
          last_test_status: string | null
          last_webhook_at: string | null
          last_webhook_error: string | null
          last_webhook_signature_ok: boolean | null
          max_bulk: number
          max_per_day: number
          max_per_minute: number
          notify_on_incoming: boolean
          phone_number_id: string | null
          provider: string
          tenant_id: string
          updated_at: string
          verify_token: string | null
          webhook_secret: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          account_sid?: string | null
          api_version?: string
          app_secret?: string | null
          auth_token?: string | null
          auto_create_customers?: boolean
          away_enabled?: boolean
          away_message?: string | null
          business_account_id?: string | null
          business_close_time?: string
          business_name?: string | null
          business_open_time?: string
          closed_days?: NonNullable<Json>
          created_at?: string
          default_format?: string
          from_number?: string | null
          greeting_enabled?: boolean
          greeting_message?: string | null
          holiday_enabled?: boolean
          holiday_message?: string | null
          id?: string
          instant_reply_enabled?: boolean
          instant_reply_message?: string | null
          is_enabled?: boolean
          last_test_at?: string | null
          last_test_error?: string | null
          last_test_status?: string | null
          last_webhook_at?: string | null
          last_webhook_error?: string | null
          last_webhook_signature_ok?: boolean | null
          max_bulk?: number
          max_per_day?: number
          max_per_minute?: number
          notify_on_incoming?: boolean
          phone_number_id?: string | null
          provider?: string
          tenant_id: string
          updated_at?: string
          verify_token?: string | null
          webhook_secret?: string | null
        }
        Update: {
          access_token?: string | null
          account_sid?: string | null
          api_version?: string
          app_secret?: string | null
          auth_token?: string | null
          auto_create_customers?: boolean
          away_enabled?: boolean
          away_message?: string | null
          business_account_id?: string | null
          business_close_time?: string
          business_name?: string | null
          business_open_time?: string
          closed_days?: NonNullable<Json>
          created_at?: string
          default_format?: string
          from_number?: string | null
          greeting_enabled?: boolean
          greeting_message?: string | null
          holiday_enabled?: boolean
          holiday_message?: string | null
          id?: string
          instant_reply_enabled?: boolean
          instant_reply_message?: string | null
          is_enabled?: boolean
          last_test_at?: string | null
          last_test_error?: string | null
          last_test_status?: string | null
          last_webhook_at?: string | null
          last_webhook_error?: string | null
          last_webhook_signature_ok?: boolean | null
          max_bulk?: number
          max_per_day?: number
          max_per_minute?: number
          notify_on_incoming?: boolean
          phone_number_id?: string | null
          provider?: string
          tenant_id?: string
          updated_at?: string
          verify_token?: string | null
          webhook_secret?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      financial_report_lines: {
        Row: {
          average_cost_at_sale: number | null
          created_at: string | null
          created_by: string | null
          customer_id: string | null
          discount_amount: number | null
          discount_type: string | null
          discount_value: number | null
          id: string | null
          is_correction: boolean | null
          payment_method: string | null
          product_id: string | null
          product_name: string | null
          profit: number | null
          promo_code: string | null
          quantity: number | null
          sale_id: string | null
          tenant_id: string | null
          total_amount: number | null
          unit_price: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      sale_account_balances: {
        Row: {
          checkout_payload: Json | null
          checkout_request_id: string | null
          checkout_result: Json | null
          created_at: string | null
          created_by: string | null
          customer_id: string | null
          customer_name: string | null
          discount_amount: number | null
          id: string | null
          invoice_number: string | null
          net_paid: number | null
          net_total: number | null
          outstanding: number | null
          payment_method: string | null
          posted_version: number | null
          profit: number | null
          subtotal: number | null
          tenant_id: string | null
          total_amount: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      accept_invitation: { Args: { _token: string }; Returns: Json }
      approve_goods_receipt: { Args: { _grn: string }; Returns: Json }
      assign_payment_customer: {
        Args: {
          _customer_id: string
          _new_customer?: Json
          _payment_id: string
        }
        Returns: Json
      }
      assign_sale_customer: {
        Args: {
          _customer_id: string
          _new_customer?: Json
          _payment_id: string
        }
        Returns: Json
      }
      check_low_stock_notifications: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_goods_receipt: {
        Args: { _approve?: boolean; _payload: Json; _request_id: string }
        Returns: Json
      }
      current_inventory_cost: { Args: { _product: string }; Returns: number }
      get_user_tenant_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_shop_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      post_checkout: {
        Args: { _payload: Json; _request_id: string }
        Returns: Json
      }
      post_customer_settlement: {
        Args: { _payload: Json; _request_id: string }
        Returns: Json
      }
      post_sale_refund: {
        Args: { _payload: Json; _request_id: string }
        Returns: Json
      }
      post_stock_adjustment: {
        Args: { _payload: Json; _request_id: string }
        Returns: Json
      }
      record_direct_inventory_adjustment: {
        Args: {
          _new_cost: number
          _new_stock: number
          _old_cost: number
          _old_stock: number
          _product: string
          _qty: number
          _tenant: string
        }
        Returns: undefined
      }
      record_standalone_payment: {
        Args: { _payload: Json; _request_id: string }
        Returns: string
      }
      refresh_po_receipts: {
        Args: { _po: string; _tenant: string }
        Returns: undefined
      }
      remove_shop_member: { Args: { _user_id: string }; Returns: undefined }
      request_inventory_reconciliation: {
        Args: { _grn: string; _proposal?: Json; _reason: string }
        Returns: string
      }
      reverse_goods_receipt: {
        Args: { _grn: string; _reason: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user" | "staff" | "viewer"
      promotion_status: "draft" | "active" | "paused" | "expired" | "completed"
      promotion_type:
        | "birthday"
        | "flash_sale"
        | "ai_suggested"
        | "manual"
        | "automated"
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
      app_role: ["admin", "user", "staff", "viewer"],
      promotion_status: ["draft", "active", "paused", "expired", "completed"],
      promotion_type: [
        "birthday",
        "flash_sale",
        "ai_suggested",
        "manual",
        "automated",
      ],
    },
  },
} as const
