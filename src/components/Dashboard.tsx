"use client";

import { useState, useEffect } from "react";
import { Wallet } from "@/lib/supabase";
import { WalletCard } from "./WalletCard";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { RefreshCw, Wallet as WalletIcon, Settings } from "lucide-react";
import Link from "next/link";

export function Dashboard() {
    const [wallets, setWallets] = useState<Wallet[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [lastUpdate, setLastUpdate] = useState<string>("");
    const [error, setError] = useState<string | null>(null);

    const fetchWallets = async () => {
        try {
            const response = await fetch("/api/wallets");
            if (!response.ok) {
                throw new Error(`Server error (${response.status})`);
            }
            const data = await response.json();
            if (data.success) {
                setWallets(data.wallets || []);
                setLastUpdate(new Date().toLocaleTimeString("id-ID"));
                setError(null);
            } else {
                setError(data.error || "Failed to fetch wallets");
            }
        } catch (err) {
            console.error("Fetch wallets error:", err);
            setError(err instanceof Error ? err.message : "Network error");
        } finally {
            setLoading(false);
        }
    };

    const syncWallets = async () => {
        setSyncing(true);
        setError(null);
        try {
            const response = await fetch("/api/sync");
            if (!response.ok) {
                throw new Error(`Sync failed (${response.status})`);
            }
            const data = await response.json();
            if (!data.success) {
                setError(data.error || "Sync failed");
            }
            await fetchWallets();
        } catch (err) {
            console.error("Sync error:", err);
            setError(err instanceof Error ? err.message : "Sync failed");
        } finally {
            setSyncing(false);
        }
    };

    useEffect(() => {
        fetchWallets();
        const interval = setInterval(fetchWallets, 30000);
        return () => clearInterval(interval);
    }, []);

    const totalBalance = wallets.reduce((sum, w) => sum + (w.balance || 0), 0);
    const activeCount = wallets.filter(w => w.is_active).length;
    const warningCount = wallets.filter(w => {
        if (!w.last_tx_at) return true;
        const hours = (Date.now() - new Date(w.last_tx_at).getTime()) / 3600000;
        return hours > 1;
    }).length;

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-zinc-950">
                <RefreshCw className="w-10 h-10 animate-spin text-cyan-500" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 text-white">
            {/* Header */}
            <header className="sticky top-0 z-10 bg-zinc-900/90 backdrop-blur-sm border-b border-zinc-800">
                <div className="max-w-5xl mx-auto px-4 py-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg">
                                <WalletIcon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Vana Monitor</h1>
                                <p className="text-xs text-zinc-500">Update: {lastUpdate}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <ThemeSwitcher />
                            <Link
                                href="/admin"
                                className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
                            >
                                <Settings className="w-4 h-4" />
                            </Link>
                            <button
                                onClick={syncWallets}
                                disabled={syncing}
                                className="flex items-center gap-2 px-3 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors disabled:opacity-50 text-sm font-medium"
                            >
                                <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
                                Sync
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            <div className="max-w-5xl mx-auto px-4 py-4">
                {/* Error Banner */}
                {error && (
                    <div className="mb-4 p-3 bg-red-950/50 border border-red-500/50 rounded-lg text-red-400 text-sm">
                        {error}
                    </div>
                )}

                {/* Stats Bar */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-zinc-900 rounded-xl p-3 border border-zinc-800">
                        <div className="text-2xl font-bold text-cyan-400">{totalBalance.toFixed(2)}</div>
                        <div className="text-xs text-zinc-500">Total VFSN</div>
                    </div>
                    <div className="bg-zinc-900 rounded-xl p-3 border border-zinc-800">
                        <div className="text-2xl font-bold text-green-400">{activeCount}</div>
                        <div className="text-xs text-zinc-500">Active</div>
                    </div>
                    <div className="bg-zinc-900 rounded-xl p-3 border border-zinc-800">
                        <div className="text-2xl font-bold text-amber-400">{warningCount}</div>
                        <div className="text-xs text-zinc-500">Warnings</div>
                    </div>
                </div>

                {/* Wallet Grid - 2 Columns */}
                <div className="grid grid-cols-2 gap-2">
                    {wallets.map((wallet) => (
                        <WalletCard key={wallet.id} wallet={wallet} />
                    ))}
                </div>

                {wallets.length === 0 && (
                    <div className="text-center py-12 text-zinc-500">
                        <WalletIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>No wallets. Add from Admin Panel.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
