import { Wallet } from '@/lib/supabase';

const ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

export function isValidAddress(address: string): boolean {
    return ADDRESS_REGEX.test(address);
}

export type WarningLevel = 'ok' | 'warn' | 'danger';

export function getHoursSinceLastTx(lastTxAt: string | null): number | null {
    if (!lastTxAt) return null;
    return (Date.now() - new Date(lastTxAt).getTime()) / 3_600_000;
}

export function getWarningLevel(lastTxAt: string | null): WarningLevel {
    const hours = getHoursSinceLastTx(lastTxAt);
    if (hours === null) return 'danger';
    if (hours > 2) return 'danger';
    if (hours > 1) return 'warn';
    return 'ok';
}

export function calculateTotalBalance(wallets: Wallet[]): number {
    return wallets.reduce((sum, w) => sum + (w.balance || 0), 0);
}

export function countWarningWallets(wallets: Wallet[]): number {
    return wallets.filter(w => getWarningLevel(w.last_tx_at) !== 'ok').length;
}

export function formatRelativeTime(dateString: string | null): string {
    if (!dateString) return '-';
    const mins = Math.floor((Date.now() - new Date(dateString).getTime()) / 60_000);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
}

export function formatDateTime(dateString: string): string {
    return new Date(dateString).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatJakartaTime(date: Date = new Date()): string {
    return date.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
}

export function truncateAddress(address: string, startLen = 6, endLen = 4): string {
    return `${address.slice(0, startLen)}...${address.slice(-endLen)}`;
}
