import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;

// Create clients only if URL is available (skip during build)
const createSupabaseClient = (): SupabaseClient | null => {
    if (!supabaseUrl || !supabaseAnonKey) {
        console.warn('Supabase credentials not found, skipping client creation');
        return null;
    }
    return createClient(supabaseUrl, supabaseAnonKey);
};

const createSupabaseAdminClient = (): SupabaseClient | null => {
    if (!supabaseUrl || !supabaseServiceKey) {
        console.warn('Supabase credentials not found, skipping admin client creation');
        return null;
    }
    return createClient(supabaseUrl, supabaseServiceKey);
};

export const supabase = createSupabaseClient();
export const supabaseAdmin = createSupabaseAdminClient();

// Types
export interface Wallet {
    id: string;
    name: string;
    address: string;
    balance: number;
    last_tx_at: string | null;
    last_checked: string | null;
    is_active: boolean;
    created_at: string;
}

export interface BalanceHistory {
    id: string;
    wallet_id: string;
    balance: number;
    tx_hash: string | null;
    tx_amount: number | null;
    recorded_at: string;
}

export interface Settings {
    key: string;
    value: Record<string, unknown>;
}
