"use client";

import { Wallet } from "@/lib/supabase";
import { AlertTriangle, ExternalLink, Clock } from "lucide-react";
import Link from "next/link";

interface WalletCardProps {
    wallet: Wallet;
}

function formatTimeAgo(dateString: string | null): string {
    if (!dateString) return "Never";

    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
}

function getWarningLevel(lastTxAt: string | null): "none" | "warning" | "danger" {
    if (!lastTxAt) return "danger";

    const date = new Date(lastTxAt);
    const now = new Date();
    const diffHours = (now.getTime() - date.getTime()) / 3600000;

    if (diffHours > 2) return "danger";
    if (diffHours > 1) return "warning";
    return "none";
}

export function WalletCard({ wallet }: WalletCardProps) {
    const warningLevel = getWarningLevel(wallet.last_tx_at);
    const shortAddress = `${wallet.address.slice(0, 8)}...${wallet.address.slice(-6)}`;

    return (
        <Link href={`/wallet/${wallet.id}`}>
            <div
                className={`p-4 rounded-xl border transition-all hover:scale-[1.02] cursor-pointer ${warningLevel === "danger"
                        ? "border-red-500 bg-red-500/10 dark:bg-red-900/20"
                        : warningLevel === "warning"
                            ? "border-yellow-500 bg-yellow-500/10 dark:bg-yellow-900/20"
                            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50"
                    }`}
            >
                <div className="flex justify-between items-start mb-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className={`font-bold text-lg ${warningLevel === "danger" ? "text-red-500" :
                                    warningLevel === "warning" ? "text-yellow-500" :
                                        "text-emerald-500"
                                }`}>
                                {wallet.name}
                            </h3>
                            {warningLevel !== "none" && (
                                <AlertTriangle className={`w-4 h-4 ${warningLevel === "danger" ? "text-red-500" : "text-yellow-500"
                                    }`} />
                            )}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-1">
                            <span className="font-mono">{shortAddress}</span>
                            <ExternalLink className="w-3 h-3" />
                        </div>
                    </div>
                    <div className="text-right">
                        <div className={`font-bold text-xl ${warningLevel === "danger" ? "text-red-500" :
                                warningLevel === "warning" ? "text-yellow-500" :
                                    "text-emerald-400"
                            }`}>
                            {wallet.balance?.toFixed(4) || "0.0000"}
                        </div>
                        <div className="text-xs text-gray-500">VFSN</div>
                    </div>
                </div>

                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <Clock className="w-3 h-3" />
                    <span>Last TX: {formatTimeAgo(wallet.last_tx_at)}</span>
                </div>
            </div>
        </Link>
    );
}
