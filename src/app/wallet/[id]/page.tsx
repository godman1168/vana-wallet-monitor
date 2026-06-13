"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Wallet } from "@/lib/supabase";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { ArrowLeft, Clock, Copy, ExternalLink, RefreshCw } from "lucide-react";
import Link from "next/link";

interface HistoryItem {
    id: string;
    balance: number;
    recorded_at: string;
    tx_hash: string | null;
    tx_amount: number | null;
}

export default function WalletDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [wallet, setWallet] = useState<Wallet | null>(null);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const walletId = params.id as string;

    useEffect(() => {
        const fetchData = async () => {
            try {
                const walletRes = await fetch("/api/wallets");
                if (!walletRes.ok) {
                    throw new Error(`Failed to load wallets (${walletRes.status})`);
                }
                const walletData = await walletRes.json();
                if (walletData.success) {
                    const found = walletData.wallets.find((w: Wallet) => w.id === walletId);
                    setWallet(found || null);
                } else {
                    setError(walletData.error || "Failed to load wallet");
                }

                const historyRes = await fetch(`/api/history?wallet_id=${walletId}&days=7`);
                if (!historyRes.ok) {
                    console.error(`History API returned ${historyRes.status}`);
                } else {
                    const historyData = await historyRes.json();
                    if (historyData.success) {
                        setHistory(historyData.history || []);
                    }
                }
            } catch (err) {
                console.error("Fetch error:", err);
                setError(err instanceof Error ? err.message : "Failed to load wallet data");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [walletId]);

    const copyAddress = () => {
        if (wallet) {
            navigator.clipboard.writeText(wallet.address);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString("id-ID", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <RefreshCw className="w-8 h-8 animate-spin text-emerald-500" />
            </div>
        );
    }

    if (error || !wallet) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                        {error || "Wallet not found"}
                    </h1>
                    <button
                        onClick={() => router.push("/")}
                        className="px-4 py-2 bg-emerald-500 text-white rounded-lg"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    // Calculate today's earnings
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEarnings = history
        .filter((h) => new Date(h.recorded_at) >= today && h.tx_amount)
        .reduce((sum, h) => sum + (h.tx_amount || 0), 0);

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
            {/* Header */}
            <header className="sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
                <div className="max-w-4xl mx-auto px-4 py-4">
                    <div className="flex items-center justify-between">
                        <Link
                            href="/"
                            className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-emerald-500 transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5" />
                            <span>Back</span>
                        </Link>
                        <ThemeSwitcher />
                    </div>
                </div>
            </header>

            <div className="max-w-4xl mx-auto px-4 py-6">
                {/* Wallet Info */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 mb-6 border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                        <h1 className="text-2xl font-bold text-emerald-500">{wallet.name}</h1>
                        <div className="text-right">
                            <div className="text-3xl font-bold text-emerald-400">
                                {wallet.balance?.toFixed(6) || "0.000000"}
                            </div>
                            <div className="text-sm text-gray-500">VFSN</div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                        <code className="flex-1 text-sm font-mono bg-gray-100 dark:bg-gray-700 p-3 rounded-lg break-all">
                            {wallet.address}
                        </code>
                        <button
                            onClick={copyAddress}
                            className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            title="Copy address"
                        >
                            <Copy className="w-4 h-4" />
                        </button>
                        <a
                            href={`https://vanascan.io/address/${wallet.address}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            title="View on Vanascan"
                        >
                            <ExternalLink className="w-4 h-4" />
                        </a>
                    </div>

                    {copied && (
                        <div className="text-sm text-emerald-500 mb-2">Address copied!</div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                                <Clock className="w-4 h-4" />
                                Last TX
                            </div>
                            <div className="font-medium text-gray-900 dark:text-white">
                                {wallet.last_tx_at
                                    ? formatDate(wallet.last_tx_at)
                                    : "No transactions"}
                            </div>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                            <div className="text-gray-500 text-sm mb-1">Today's Earnings</div>
                            <div className="font-bold text-emerald-500">
                                +{todayEarnings.toFixed(6)} VFSN
                            </div>
                        </div>
                    </div>
                </div>

                {/* History */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                        Balance History (7 Days)
                    </h2>

                    {history.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            No history available
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                            {history.slice(0, 50).map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                                >
                                    <div>
                                        <div className="text-sm text-gray-500">
                                            {formatDate(item.recorded_at)}
                                        </div>
                                        {item.tx_hash && (
                                            <div className="text-xs font-mono text-gray-400">
                                                {item.tx_hash.slice(0, 16)}...
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <div className="font-medium text-gray-900 dark:text-white">
                                            {item.balance.toFixed(6)}
                                        </div>
                                        {item.tx_amount && (
                                            <div className="text-xs text-emerald-500">
                                                +{item.tx_amount.toFixed(6)}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
