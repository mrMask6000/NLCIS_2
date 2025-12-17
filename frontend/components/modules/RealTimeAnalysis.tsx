"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { analyzeComplaint, AnalysisResponse } from "@/lib/api";
import { cn } from "@/lib/utils";

const languages = [
    { value: "en", label: "English" },
    { value: "hi", label: "Hindi" },
    { value: "as", label: "Assamese" },
    { value: "es", label: "Spanish" },
    { value: "fr", label: "French" },
];

export const RealTimeAnalysis = () => {
    const [text, setText] = useState("");
    const [language, setLanguage] = useState("en");
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<AnalysisResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleAnalyze = async () => {
        if (!text.trim()) return;

        setIsLoading(true);
        setError(null);
        try {
            const data = await analyzeComplaint(text, language);
            setResult(data);
        } catch (err) {
            setError("Failed to analyze complaint. Please ensure the backend is running.");
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const getSentimentColor = (label: string) => {
        switch (label?.toLowerCase()) {
            case "positive": return "text-green-400 border-green-500/50 bg-green-500/10";
            case "negative": return "text-red-400 border-red-500/50 bg-red-500/10";
            default: return "text-yellow-400 border-yellow-500/50 bg-yellow-500/10";
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Input Section */}
            <GlassCard className="space-y-6">
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Sparkles className="text-digital-gold" size={20} />
                        Real-Time Intelligence
                    </h2>
                    <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-sm text-white focus:outline-none focus:ring-2 focus:ring-govtech-blue"
                    >
                        {languages.map((lang) => (
                            <option key={lang.value} value={lang.value} className="bg-midnight-blue">
                                {lang.label}
                            </option>
                        ))}
                    </select>
                </div>

                <Textarea
                    placeholder="Enter complaint text here..."
                    className="min-h-[200px] text-lg resize-none"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                />

                <div className="flex justify-end">
                    <Button
                        onClick={handleAnalyze}
                        isLoading={isLoading}
                        className="w-full md:w-auto bg-gradient-to-r from-govtech-blue to-digital-gold hover:opacity-90"
                    >
                        {!isLoading && <Send className="mr-2 h-4 w-4" />}
                        Run Deep Scan
                    </Button>
                </div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-2"
                    >
                        <AlertCircle size={16} />
                        {error}
                    </motion.div>
                )}
            </GlassCard>

            {/* Output Section */}
            <div className="space-y-6">
                <AnimatePresence mode="wait">
                    {result ? (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            {/* Sentiment & Topic Cards */}
                            <div className="grid grid-cols-2 gap-4">
                                <GlassCard className={cn("flex flex-col items-center justify-center py-8", getSentimentColor(result.sentiment_label))}>
                                    <h3 className="text-sm font-medium opacity-80 uppercase tracking-wider">Sentiment</h3>
                                    <p className="text-3xl font-bold mt-2">{result.sentiment_label}</p>
                                    <p className="text-xs mt-1 opacity-70">Score: {result.vader_score.toFixed(2)}</p>
                                </GlassCard>

                                <GlassCard className="flex flex-col items-center justify-center py-8 border-govtech-blue/30 bg-govtech-blue/5">
                                    <h3 className="text-sm font-medium text-govtech-blue uppercase tracking-wider">Topic</h3>
                                    <p className="text-xl font-bold text-white mt-2 text-center px-2">
                                        {result.topic.split('_').slice(1).join(' ').substring(0, 20)}...
                                    </p>
                                    <p className="text-xs text-gray-400 mt-1">AI Confidence: High</p>
                                </GlassCard>
                            </div>

                            {/* Summary Card */}
                            <GlassCard className="relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-digital-gold to-govtech-blue" />
                                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                                    <CheckCircle2 className="text-green-400" size={18} />
                                    AI Summary
                                </h3>
                                <p className="text-gray-300 leading-relaxed">
                                    {result.summary}
                                </p>
                                {result.translated_text !== result.original_text && (
                                    <div className="mt-4 pt-4 border-t border-white/10">
                                        <p className="text-xs text-gray-500 mb-1">Translated from {language.toUpperCase()}</p>
                                        <p className="text-sm text-gray-400 italic">&quot;{result.translated_text}&quot;</p>
                                    </div>
                                )}
                            </GlassCard>
                        </motion.div>
                    ) : (
                        <GlassCard className="h-full flex flex-col items-center justify-center text-center p-12 opacity-50 border-dashed">
                            <Sparkles className="w-16 h-16 text-gray-600 mb-4" />
                            <h3 className="text-xl font-bold text-gray-400">Ready to Analyze</h3>
                            <p className="text-gray-500 mt-2">
                                Enter text and run a deep scan to see AI insights here.
                            </p>
                        </GlassCard>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};
