import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server-side client with service role key
export const supabaseAdmin = createClient(
    supabaseUrl,
    process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey
);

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
