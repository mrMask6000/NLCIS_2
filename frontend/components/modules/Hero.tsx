"use client";

import React from "react";
import { motion } from "framer-motion";

import { GlassCard } from "@/components/ui/GlassCard";

export const Hero = () => {
    return (
        <div className="w-full space-y-8 mb-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-4xl md:text-5xl font-bold text-white mb-2"
                    >
                        Neuro-Linguistic <br />
                        <span className="text-gradient">Complaint Intelligence System</span>
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="text-gray-400 max-w-xl"
                    >
                        Advanced AI-powered analysis for citizen grievances.
                        Real-time sentiment tracking, topic modeling, and automated summarization.
                    </motion.p>
                </div>

                <GlassCard className="flex items-center space-x-4 py-3 px-6 bg-green-500/10 border-green-500/20">
                    <div className="relative">
                        <div className="w-3 h-3 bg-green-500 rounded-full animate-ping absolute top-0 left-0" />
                        <div className="w-3 h-3 bg-green-500 rounded-full relative" />
                    </div>
                    <div>
                        <p className="text-xs text-green-400 font-bold uppercase tracking-wider">System Online</p>
                        <p className="text-xs text-gray-400">Latency: 24ms</p>
                    </div>
                </GlassCard>
            </div>


        </div>
    );
};
