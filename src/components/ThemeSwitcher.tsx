"use client";

import { useTheme } from "next-themes";
import { Sun, Moon, Zap } from "lucide-react";

export function ThemeSwitcher() {
    const { theme, setTheme } = useTheme();

    const themes = [
        { id: "dark", icon: Moon, label: "Dark" },
        { id: "light", icon: Sun, label: "Light" },
        { id: "system", icon: Zap, label: "Auto" },
    ];

    return (
        <div className="flex bg-zinc-800 rounded-lg p-0.5">
            {themes.map(({ id, icon: Icon }) => (
                <button
                    key={id}
                    onClick={() => setTheme(id)}
                    className={`p-2 rounded-md transition-colors ${theme === id ? "bg-zinc-700 text-cyan-400" : "text-zinc-400 hover:text-white"
                        }`}
                    title={id}
                >
                    <Icon className="w-4 h-4" />
                </button>
            ))}
        </div>
    );
}
