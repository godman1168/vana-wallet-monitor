-- ============================================
-- SUPABASE DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Wallets table
CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    address TEXT NOT NULL UNIQUE,
    balance NUMERIC DEFAULT 0,
    last_tx_at TIMESTAMPTZ,
    last_checked TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Balance history table (auto-cleanup after 7 days)
CREATE TABLE IF NOT EXISTS balance_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID REFERENCES wallets(id) ON DELETE CASCADE,
    balance NUMERIC NOT NULL,
    tx_hash TEXT,
    tx_amount NUMERIC,
    recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_wallets_address ON wallets(address);
CREATE INDEX IF NOT EXISTS idx_wallets_is_active ON wallets(is_active);
CREATE INDEX IF NOT EXISTS idx_balance_history_wallet_id ON balance_history(wallet_id);
CREATE INDEX IF NOT EXISTS idx_balance_history_recorded_at ON balance_history(recorded_at);

-- ============================================
-- INSERT DEFAULT 30 WALLETS
-- ============================================

INSERT INTO wallets (name, address, is_active) VALUES
    ('RDP1', '0x969cc633f02106cdeb430ec3c294870c62b9d11b', true),
    ('RDP2', '0x3473755d5a4dea305598a3575056eced4fea8071', true),
    ('RDP3', '0xe6861f7079305d1ede0de87573b04be235808272', true),
    ('RDP4', '0x48c251b84978b3df7e2c3e5eed49514cdda0312e', true),
    ('RDP5', '0x6f85574694060b8c647c29564079cf82fc129325', true),
    ('RDP6', '0x67b1cc39b662b44592d4eff8ed94cc413ed5770f', true),
    ('RDP7', '0x8036145d67f750acaf84aeb85d0a667d8dc3692d', true),
    ('RDP8', '0xc6cd242e13d1bfcac1f6d8d8d50e3db67a09abf7', true),
    ('RDP9', '0xc8028fbf6826634551a4fb3d783fe09578642677', true),
    ('RDP10', '0xcdcda001e3cd234f9d08e9bd0f75f718b9dda1b2', true),
    ('RDP11', '0x70f8c59c263160e726dfa9a358060aa4bbb63b62', true),
    ('RDP12', '0x8db5d5c57a4720aede211d14b09a486de2934810', true),
    ('RDP13', '0x8ed4e0e7ba2da7aa967897a18e993f84f8f9e895', true),
    ('RDP14', '0xc26496748973cb4f806f5cdc10729b6d6be8bbc0', true),
    ('RDP15', '0xe0e9bebe794437160230a2831e7cbca551dbba6a', true),
    ('RDP16', '0x8859b426a544251f302d167805c3fc1ca22787d9', true),
    ('RDP17', '0x9a6036ef428b11abbb497b092534d8a2000397d0', true),
    ('RDP18', '0xa52fc6ad98ee8d4b1d622db8a9e943e5391e67df', true),
    ('RDP19', '0xe1aab38d379a81ccf0fe877eaee4ca62c33dd453', true),
    ('RDP20', '0xb99dfeddcd295d9c5cb9b73bc26cb6e5d891cbcf', true),
    ('RDP21', '0xaac55e0eef546736a47a7fc6e882bd0381e766df', true),
    ('RDP22', '0xa6cbab13d927d87022b5ecaf21375c2def185482', true),
    ('RDP23', '0x5ddbeee18b7588dffee84e3116bb5470eda873c7', true),
    ('RDP24', '0x558e70c94f4a5c42f143cc05a2bf6d786429a295', true),
    ('RDP25', '0xf343fd05127a9c9173440da95c274e96c1370b3a', true),
    ('RDP26', '0x316da805bfef86cd899790e6d14e18badb12b1f2', true),
    ('RDP27', '0x8dfccf7ec202d2bcb106c812f7d28769381c54ab', true),
    ('RDP28', '0xea7c5e1ed97f79315eb674f3264bf2d9414ef8b7', true),
    ('RDP29', '0x3d4296c445a0273653e674c42e9cc3f5b5ab78a8', true),
    ('RDP30', '0xe748675b3c3bbd27f6da876093aa89bffadc286b', true)
ON CONFLICT (address) DO NOTHING;

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE balance_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Allow all operations for service role
CREATE POLICY "Allow all for service role" ON wallets FOR ALL USING (true);
CREATE POLICY "Allow all for service role" ON balance_history FOR ALL USING (true);
CREATE POLICY "Allow all for service role" ON settings FOR ALL USING (true);

-- Allow read for anon
CREATE POLICY "Allow read for anon" ON wallets FOR SELECT USING (true);
CREATE POLICY "Allow read for anon" ON balance_history FOR SELECT USING (true);

-- ============================================
-- FUNCTION: Auto-cleanup old history (7 days)
-- ============================================

CREATE OR REPLACE FUNCTION cleanup_old_history()
RETURNS void AS $$
BEGIN
    DELETE FROM balance_history
    WHERE recorded_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;
