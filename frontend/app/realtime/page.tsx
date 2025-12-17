"use client";

import { RealTimeAnalysis } from "@/components/modules/RealTimeAnalysis";

export default function RealtimePage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-govtech-blue to-digital-gold">
                Single Analyser
            </h1>
            <RealTimeAnalysis />
        </div>
    );
}
