"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Wallet } from "@/lib/supabase";
import {
    Plus,
    Trash2,
    Edit2,
    Save,
    X,
    LogOut,
    RefreshCw,
    Wallet as WalletIcon,
    FileDown,
    Send,
} from "lucide-react";

export default function AdminDashboardPage() {
    const router = useRouter();
    const [wallets, setWallets] = useState<Wallet[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [newWallet, setNewWallet] = useState({ name: "", address: "" });
    const [editWallet, setEditWallet] = useState({ name: "", address: "" });
    const [message, setMessage] = useState({ type: "", text: "" });

    useEffect(() => {
        checkAuth();
        fetchWallets();
    }, []);

    const checkAuth = async () => {
        try {
            const response = await fetch("/api/auth");
            const data = await response.json();
            if (!data.authenticated) {
                router.push("/admin");
            }
        } catch {
            router.push("/admin");
        }
    };

    const fetchWallets = async () => {
        try {
            const response = await fetch("/api/wallets");
            if (!response.ok) {
                throw new Error(`Server error (${response.status})`);
            }
            const data = await response.json();
            if (data.success) {
                setWallets(data.wallets || []);
            } else {
                setMessage({ type: "error", text: data.error || "Failed to fetch wallets" });
            }
        } catch (error) {
            console.error("Fetch error:", error);
            setMessage({ type: "error", text: error instanceof Error ? error.message : "Failed to load wallets" });
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        try {
            await fetch("/api/auth", { method: "DELETE" });
        } catch (error) {
            console.error("Logout error:", error);
        }
        router.push("/admin");
    };

    const handleSync = async () => {
        setSyncing(true);
        setMessage({ type: "", text: "" });
        try {
            const response = await fetch("/api/sync");
            const data = await response.json();
            if (data.success) {
                setMessage({
                    type: "success",
                    text: `Synced ${data.synced} wallets. Warnings: ${data.warnings}, Errors: ${data.errors}`,
                });
                fetchWallets();
            } else {
                setMessage({ type: "error", text: data.error || "Sync failed" });
            }
        } catch {
            setMessage({ type: "error", text: "Sync failed" });
        } finally {
            setSyncing(false);
        }
    };

    const handleAddWallet = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage({ type: "", text: "" });

        try {
            const response = await fetch("/api/wallets", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newWallet),
            });
            const data = await response.json();

            if (data.success) {
                setMessage({ type: "success", text: "Wallet added successfully" });
                setNewWallet({ name: "", address: "" });
                setShowAddForm(false);
                fetchWallets();
            } else {
                setMessage({ type: "error", text: data.error || "Failed to add wallet" });
            }
        } catch {
            setMessage({ type: "error", text: "Failed to add wallet" });
        }
    };

    const handleEditWallet = async (id: string) => {
        setMessage({ type: "", text: "" });

        try {
            const response = await fetch("/api/wallets", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, ...editWallet }),
            });
            const data = await response.json();

            if (data.success) {
                setMessage({ type: "success", text: "Wallet updated" });
                setEditingId(null);
                fetchWallets();
            } else {
                setMessage({ type: "error", text: data.error || "Failed to update" });
            }
        } catch {
            setMessage({ type: "error", text: "Failed to update" });
        }
    };

    const handleDeleteWallet = async (id: string, name: string) => {
        if (!confirm(`Are you sure you want to delete ${name}?`)) return;
        setMessage({ type: "", text: "" });

        try {
            const response = await fetch(`/api/wallets?id=${id}`, { method: "DELETE" });
            const data = await response.json();

            if (data.success) {
                setMessage({ type: "success", text: "Wallet deleted" });
                fetchWallets();
            } else {
                setMessage({ type: "error", text: data.error || "Failed to delete" });
            }
        } catch {
            setMessage({ type: "error", text: "Failed to delete" });
        }
    };

    const handleToggleActive = async (wallet: Wallet) => {
        try {
            const response = await fetch("/api/wallets", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: wallet.id, is_active: !wallet.is_active }),
            });
            if (!response.ok) {
                throw new Error(`Server error (${response.status})`);
            }
            const data = await response.json();
            if (!data.success) {
                setMessage({ type: "error", text: data.error || "Failed to toggle wallet" });
            }
            fetchWallets();
        } catch (error) {
            console.error("Toggle error:", error);
            setMessage({ type: "error", text: error instanceof Error ? error.message : "Failed to toggle wallet status" });
        }
    };

    const exportCSV = () => {
        const headers = ["Name", "Address", "Balance", "Last TX", "Active"];
        const rows = wallets.map((w) => [
            w.name,
            w.address,
            w.balance?.toString() || "0",
            w.last_tx_at || "",
            w.is_active ? "Yes" : "No",
        ]);
        const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `wallets-${new Date().toISOString().split("T")[0]}.csv`;
        a.click();
    };

    const testTelegram = async () => {
        try {
            const response = await fetch("/api/sync");
            const data = await response.json();
            setMessage({
                type: data.success ? "success" : "error",
                text: data.success ? "Telegram notification sent!" : "Failed to send",
            });
        } catch {
            setMessage({ type: "error", text: "Failed to test Telegram" });
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-900">
                <RefreshCw className="w-8 h-8 animate-spin text-emerald-500" />
            </div>
        );
    }

    const totalBalance = wallets.reduce((sum, w) => sum + (w.balance || 0), 0);

    return (
        <div className="min-h-screen bg-gray-900 text-white">
            {/* Header */}
            <header className="bg-gray-800 border-b border-gray-700 p-4">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <WalletIcon className="w-8 h-8 text-emerald-500" />
                        <div>
                            <h1 className="text-xl font-bold">Admin Panel</h1>
                            <p className="text-sm text-gray-400">
                                {wallets.length} wallets | Total: {totalBalance.toFixed(4)} VFSN
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <a
                            href="/"
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                        >
                            Dashboard
                        </a>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"
                        >
                            <LogOut className="w-4 h-4" />
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <div className="max-w-6xl mx-auto p-4">
                {/* Message */}
                {message.text && (
                    <div
                        className={`p-4 rounded-lg mb-4 ${message.type === "success"
                                ? "bg-green-500/20 border border-green-500 text-green-400"
                                : "bg-red-500/20 border border-red-500 text-red-400"
                            }`}
                    >
                        {message.text}
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 mb-6">
                    <button
                        onClick={() => setShowAddForm(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        Add Wallet
                    </button>
                    <button
                        onClick={handleSync}
                        disabled={syncing}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors disabled:opacity-50"
                    >
                        <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
                        {syncing ? "Syncing..." : "Sync All"}
                    </button>
                    <button
                        onClick={testTelegram}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 rounded-lg transition-colors"
                    >
                        <Send className="w-4 h-4" />
                        Test Telegram
                    </button>
                    <button
                        onClick={exportCSV}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                    >
                        <FileDown className="w-4 h-4" />
                        Export CSV
                    </button>
                </div>

                {/* Add Form */}
                {showAddForm && (
                    <div className="bg-gray-800 rounded-xl p-4 mb-6 border border-gray-700">
                        <h3 className="font-bold mb-4">Add New Wallet</h3>
                        <form onSubmit={handleAddWallet} className="flex flex-wrap gap-4">
                            <input
                                type="text"
                                placeholder="Name (e.g., RDP31)"
                                value={newWallet.name}
                                onChange={(e) => setNewWallet({ ...newWallet, name: e.target.value })}
                                className="flex-1 min-w-[150px] px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                required
                            />
                            <input
                                type="text"
                                placeholder="Address (0x...)"
                                value={newWallet.address}
                                onChange={(e) => setNewWallet({ ...newWallet, address: e.target.value })}
                                className="flex-[2] min-w-[300px] px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                required
                            />
                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg transition-colors"
                                >
                                    Add
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowAddForm(false)}
                                    className="px-4 py-2 bg-gray-600 hover:bg-gray-500 rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Wallets Table */}
                <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-700/50">
                                <tr>
                                    <th className="text-left p-4 font-medium">Name</th>
                                    <th className="text-left p-4 font-medium">Address</th>
                                    <th className="text-right p-4 font-medium">Balance</th>
                                    <th className="text-center p-4 font-medium">Active</th>
                                    <th className="text-center p-4 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {wallets.map((wallet) => (
                                    <tr key={wallet.id} className="border-t border-gray-700 hover:bg-gray-700/30">
                                        <td className="p-4">
                                            {editingId === wallet.id ? (
                                                <input
                                                    type="text"
                                                    value={editWallet.name}
                                                    onChange={(e) => setEditWallet({ ...editWallet, name: e.target.value })}
                                                    className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded"
                                                />
                                            ) : (
                                                <span className="font-medium text-emerald-400">{wallet.name}</span>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            {editingId === wallet.id ? (
                                                <input
                                                    type="text"
                                                    value={editWallet.address}
                                                    onChange={(e) => setEditWallet({ ...editWallet, address: e.target.value })}
                                                    className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded font-mono text-sm"
                                                />
                                            ) : (
                                                <span className="font-mono text-sm text-gray-400">
                                                    {wallet.address.slice(0, 10)}...{wallet.address.slice(-8)}
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-4 text-right font-mono">
                                            {wallet.balance?.toFixed(4) || "0.0000"}
                                        </td>
                                        <td className="p-4 text-center">
                                            <button
                                                onClick={() => handleToggleActive(wallet)}
                                                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${wallet.is_active
                                                        ? "bg-green-500/20 text-green-400"
                                                        : "bg-gray-600 text-gray-400"
                                                    }`}
                                            >
                                                {wallet.is_active ? "Active" : "Inactive"}
                                            </button>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center justify-center gap-2">
                                                {editingId === wallet.id ? (
                                                    <>
                                                        <button
                                                            onClick={() => handleEditWallet(wallet.id)}
                                                            className="p-2 bg-emerald-500/20 hover:bg-emerald-500/30 rounded-lg text-emerald-400"
                                                        >
                                                            <Save className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => setEditingId(null)}
                                                            className="p-2 bg-gray-600 hover:bg-gray-500 rounded-lg"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <button
                                                            onClick={() => {
                                                                setEditingId(wallet.id);
                                                                setEditWallet({ name: wallet.name, address: wallet.address });
                                                            }}
                                                            className="p-2 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg text-blue-400"
                                                        >
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteWallet(wallet.id, wallet.name)}
                                                            className="p-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {wallets.length === 0 && (
                        <div className="text-center py-12 text-gray-500">
                            No wallets yet. Click "Add Wallet" to get started.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
