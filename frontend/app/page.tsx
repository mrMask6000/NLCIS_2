"use client";

import React from "react";
import { Hero } from "@/components/modules/Hero";
import { Activity, FileSpreadsheet } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="space-y-12">
      <Hero />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link href="/realtime" className="group">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-govtech-blue/50 transition-all cursor-pointer h-full"
          >
            <div className="flex items-center space-x-4 mb-4">
              <div className="p-3 rounded-lg bg-blue-500/20 text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                <Activity size={32} />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Single Analyser</h2>
            </div>
            <p className="text-muted-foreground text-lg">
              Analyze individual complaints in real-time. Detect emotion, sentiment, and key topics instantly.
            </p>
          </motion.div>
        </Link>

        <Link href="/batch" className="group">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-digital-gold/50 transition-all cursor-pointer h-full"
          >
            <div className="flex items-center space-x-4 mb-4">
              <div className="p-3 rounded-lg bg-amber-500/20 text-amber-400 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                <FileSpreadsheet size={32} />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Batch Processor</h2>
            </div>
            <p className="text-muted-foreground text-lg">
              Upload large datasets for comprehensive analysis. Process thousands of records in minutes.
            </p>
          </motion.div>
        </Link>
      </div>
    </div>
  );
}
