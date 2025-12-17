"use client";

import React from "react";
import { Sidebar } from "@/components/modules/Sidebar";

export function AppLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen bg-background text-foreground overflow-hidden">
            <Sidebar />
            <main className="flex-1 ml-20 md:ml-24 lg:ml-64 p-8 overflow-y-auto h-screen scrollbar-hide text-foreground">
                <div className="max-w-7xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}
