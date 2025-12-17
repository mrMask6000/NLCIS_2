"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { LayoutDashboard, Activity, FileSpreadsheet, Settings, Menu, X, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", id: "dashboard", href: "/" },
    { icon: Activity, label: "Single Analyser", id: "single", href: "/realtime" },
    { icon: FileSpreadsheet, label: "Batch Analysis", id: "batch", href: "/batch" },
    { icon: Settings, label: "Settings", id: "settings", href: "/settings" },
];

export const Sidebar = () => {
    const [isOpen, setIsOpen] = useState(true);

    return (
        <motion.div
            animate={{ width: isOpen ? 240 : 80 }}
            className="h-screen fixed left-0 top-0 z-50 bg-white/80 dark:bg-midnight-blue/80 backdrop-blur-xl border-r border-gray-200 dark:border-white/10 flex flex-col transition-all duration-300 shadow-xl dark:shadow-none"
        >
            <div className="p-4 flex items-center justify-between">
                {isOpen && (
                    <motion.h1
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-govtech-blue to-digital-gold"
                    >
                        NLCIS
                    </motion.h1>
                )}
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors text-gray-600 dark:text-gray-300"
                >
                    {isOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </div>

            <nav className="flex-1 mt-8 px-2 space-y-2">
                {menuItems.map((item) => (
                    <Link
                        key={item.id}
                        href={item.href}
                        className={cn(
                            "w-full flex items-center p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-all group",
                            !isOpen && "justify-center"
                        )}
                    >
                        <item.icon size={24} className="text-gray-500 dark:text-gray-400 group-hover:text-govtech-blue dark:group-hover:text-digital-gold transition-colors" />
                        {isOpen && (
                            <motion.span
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="ml-3 text-sm font-medium text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white"
                            >
                                {item.label}
                            </motion.span>
                        )}
                    </Link>
                ))}
            </nav>

            <div className="p-4 border-t border-gray-200 dark:border-white/10">
                <div className={cn("flex items-center", !isOpen && "justify-center")}>
                    <ThemeToggle />
                    {isOpen && <span className="ml-3 text-sm font-medium text-gray-600 dark:text-gray-300">Theme</span>}
                </div>

                <button
                    onClick={() => window.location.reload()}
                    className={cn(
                        "w-full flex items-center p-2 mt-4 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-all text-gray-600 dark:text-gray-300 group",
                        !isOpen && "justify-center"
                    )}
                >
                    <RefreshCw size={20} className="group-hover:text-red-500 transition-colors" />
                    {isOpen && <span className="ml-3 text-sm font-medium">Refresh App</span>}
                </button>
            </div>
        </motion.div>
    );
};
