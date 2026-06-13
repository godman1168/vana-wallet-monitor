"use client";

import { Wallet } from "@/lib/supabase";
import { getWarningLevel, formatRelativeTime, truncateAddress } from "@/lib/wallet-utils";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";

interface WalletCardProps {
    wallet: Wallet;
}

export function WalletCard({ wallet }: WalletCardProps) {
    const level = getWarningLevel(wallet.last_tx_at);

    const colors = {
        ok: "border-zinc-700 bg-zinc-900",
        warn: "border-amber-500/50 bg-amber-950/30",
        danger: "border-red-500/50 bg-red-950/30",
    };

    const textColors = {
        ok: "text-cyan-400",
        warn: "text-amber-400",
        danger: "text-red-400",
    };

    return (
        <Link href={`/wallet/${wallet.id}`}>
            <div className={`p-3 rounded-lg border ${colors[level]} hover:opacity-80 transition-opacity cursor-pointer`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className={`font-bold ${textColors[level]}`}>{wallet.name}</span>
                        {level !== "ok" && <AlertTriangle className={`w-3 h-3 ${textColors[level]}`} />}
                    </div>
                    <span className={`font-mono font-bold ${textColors[level]}`}>
                        {wallet.balance?.toFixed(2) || "0.00"}
                    </span>
                </div>
                <div className="flex items-center justify-between mt-1 text-xs text-zinc-500">
                    <span className="font-mono">{truncateAddress(wallet.address)}</span>
                    <span>{formatRelativeTime(wallet.last_tx_at)} ago</span>
                </div>
            </div>
        </Link>
    );
}
