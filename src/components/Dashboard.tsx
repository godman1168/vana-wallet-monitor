"use client";

import { useState, useEffect } from "react";
import { Wallet } from "@/lib/supabase";
import { WalletCard } from "./WalletCard";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { RefreshCw, Wallet as WalletIcon, AlertTriangle, CheckCircle, Settings } from "lucide-react";
import Link from "next/link";

export function Dashboard() {
    const [wallets, setWallets] = useState<Wallet[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [lastUpdate, setLastUpdate] = useState<string>("");
    const [error, setError] = useState<string>("");

    const fetchWallets = async () => {
        try {
            const response = await fetch("/api/wallets");
            const data = await response.json();
            if (data.success) {
                setWallets(data.wallets || []);
                setLastUpdate(new Date().toLocaleTimeString("id-ID"));
                setError("");
            } else {
                setError(data.error || "Failed to fetch wallets");
            }
        } catch (err) {
            setError("Network error");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const syncWallets = async () => {
        setSyncing(true);
        try {
            const response = await fetch("/api/sync");
            const data = await response.json();
            if (data.success) {
                await fetchWallets();
            }
        } catch (err) {
            console.error("Sync error:", err);
        } finally {
            setSyncing(false);
        }
    };

    useEffect(() => {
        fetchWallets();
        // Auto refresh every 30 seconds
        const interval = setInterval(fetchWallets, 30000);
        return () => clearInterval(interval);
    }, []);

    const totalBalance = wallets.reduce((sum, w) => sum + (w.balance || 0), 0);
    const activeWallets = wallets.filter(w => w.is_active).length;
    const warningWallets = wallets.filter(w => {
        if (!w.last_tx_at) return true;
        const hours = (Date.now() - new Date(w.last_tx_at).getTime()) / 3600000;
        return hours > 1;
    }).length;

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
            {/* Header */}
            <header className="sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
                <div className="max-w-6xl mx-auto px-4 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-emerald-500 rounded-lg">
                                <WalletIcon className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                                    Vana Wallet Monitor
                                </h1>
                                <p className="text-xs text-gray-500">
                                    Last update: {lastUpdate || "Never"}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <ThemeSwitcher />
                            <Link
                                href="/admin"
                                className="p-2 rounded-lg bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 transition-colors"
                                title="Admin Panel"
                            >
                                <Settings className="w-5 h-5" />
                            </Link>
                            <button
                                onClick={syncWallets}
                                disabled={syncing}
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors disabled:opacity-50"
                            >
                                <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
                                {syncing ? "Syncing..." : "Sync"}
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Stats */}
            <div className="max-w-6xl mx-auto px-4 py-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                        <div className="text-2xl font-bold text-emerald-500">{totalBalance.toFixed(4)}</div>
                        <div className="text-sm text-gray-500">Total VFSN</div>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                        <div className="text-2xl font-bold text-blue-500">{wallets.length}</div>
                        <div className="text-sm text-gray-500">Total Wallets</div>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            <span className="text-2xl font-bold text-green-500">{activeWallets}</span>
                        </div>
                        <div className="text-sm text-gray-500">Active</div>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-yellow-500" />
                            <span className="text-2xl font-bold text-yellow-500">{warningWallets}</span>
                        </div>
                        <div className="text-sm text-gray-500">Warnings</div>
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="mb-6 p-4 bg-red-100 dark:bg-red-900/30 border border-red-500 rounded-lg text-red-700 dark:text-red-300">
                        {error}
                    </div>
                )}

                {/* Wallets Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {wallets.map((wallet) => (
                        <WalletCard key={wallet.id} wallet={wallet} />
                    ))}
                </div>

                {wallets.length === 0 && !error && (
                    <div className="text-center py-12 text-gray-500">
                        <WalletIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>No wallets found. Add wallets from the Admin Panel.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
