"use client";

import { BatchProcessor } from "@/components/modules/BatchProcessor";

export default function BatchPage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-govtech-blue to-digital-gold">
                Batch Processor
            </h1>
            <BatchProcessor />
        </div>
    );
}
