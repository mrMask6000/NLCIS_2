"use client";

import React, { useState } from "react";

import {
    UploadCloud, FileText, Download, BarChart2, PieChart,
    ChevronLeft, ChevronRight, AlertCircle, CheckCircle, HelpCircle, Activity, Loader2
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart as RePieChart, Pie, Cell, Legend
} from "recharts";
import { utils } from "xlsx"; // Keep utils for export

// Update Interface to match Backend
interface BatchRow {
    id: number;
    original_text: string;
    translated_text: string;
    summary: string;
    sentiment_label: string;
    vader_score: number;
    confidence: number;
    topic: string;
}

interface BatchResponse {
    status: string;
    summary_stats: {
        total: number;
        sentiment_distribution: { [key: string]: number };
        top_topic: string;
        avg_confidence: number;
    };
    rows: BatchRow[];
}

const ITEMS_PER_PAGE = 10;
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const BatchProcessor = () => {
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processedData, setProcessedData] = useState<BatchRow[]>([]);

    // pagination state
    const [currentPage, setCurrentPage] = useState(1);

    const [analyticsData, setAnalyticsData] = useState<{
        sentiment: { name: string; value: number; color: string }[];
        topics: { name: string; value: number }[];
        metrics: {
            total: number;
            sentimentScore: number;
            topTopic: string;
            avgConfidence: number;
        };
    }>({
        sentiment: [],
        topics: [],
        metrics: { total: 0, sentimentScore: 0, topTopic: "N/A", avgConfidence: 0 }
    });

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setProcessedData([]);
            setCurrentPage(1);
        }
    };

    const handleProcess = async () => {
        if (!file) return;
        setIsProcessing(true);
        setProcessedData([]);
        setCurrentPage(1);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch(`${API_URL}/analyze_batch`, {
                method: 'POST',
                body: formData,
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || "Batch processing failed.");
            }

            const data: BatchResponse = await res.json();

            // Map Backend Stats to Frontend State
            const sentimentStats = data.summary_stats.sentiment_distribution;
            const sentimentChartData = [
                { name: "Positive", value: sentimentStats.Positive || 0, color: "#3B82F6" }, // Blue
                { name: "Neutral", value: sentimentStats.Neutral || 0, color: "#64748B" },  // Slate
                { name: "Negative", value: sentimentStats.Negative || 0, color: "#F59E0B" }, // Gold
            ].filter(d => d.value > 0);

            // Calculate Sentiment Score %
            const total = data.summary_stats.total;
            const posCount = sentimentStats.Positive || 0;
            const sentimentScore = total > 0 ? Math.round((posCount / total) * 100) : 0;

            // Recalculate Topic Counts for Chart (Backend computes Top Topic but maybe we want distrib for chart)
            // Or just iterate rows again quickly since N=50
            const topicCounts: Record<string, number> = {};
            data.rows.forEach(r => {
                let t = r.topic;
                // Clean again just in case
                const parts = t.split("_");
                if (parts.length > 1 && !isNaN(parseInt(parts[0]))) {
                    t = parts.slice(1).join(" ");
                }
                topicCounts[t] = (topicCounts[t] || 0) + 1;
            });

            const topicChartData = Object.entries(topicCounts)
                .map(([name, value]) => ({ name, value }))
                .sort((a, b) => b.value - a.value)
                .slice(0, 5);

            setAnalyticsData({
                sentiment: sentimentChartData,
                topics: topicChartData,
                metrics: {
                    total: data.summary_stats.total,
                    sentimentScore: sentimentScore,
                    topTopic: data.summary_stats.top_topic,
                    avgConfidence: parseFloat(data.summary_stats.avg_confidence.toFixed(2))
                }
            });

            setProcessedData(data.rows);

        } catch (error: unknown) {
            console.error("Processing failed:", error);
            const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
            alert(`Error: ${errorMessage}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const downloadReport = () => {
        if (processedData.length === 0) return;

        const worksheet = utils.json_to_sheet(processedData.map(d => ({
            OriginalText: d.original_text,
            Sentiment: d.sentiment_label,
            Topic: d.topic,
            Confidence: d.confidence
        })));
        const workbook = utils.book_new();
        utils.book_append_sheet(workbook, worksheet, "Analysis Report");
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        import("xlsx").then(xlsx => {
            xlsx.writeFile(workbook, `analysis_report_${timestamp}.xlsx`);
        });
    };

    // Pagination Logic
    const totalPages = Math.ceil(processedData.length / ITEMS_PER_PAGE);
    const paginatedData = processedData.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const getSentimentBadge = (label: string) => {
        switch (label) {
            case "Positive": return <span className="px-2 py-1 bg-govtech-blue/20 text-govtech-blue text-xs rounded-full border border-govtech-blue/30 flex items-center gap-1 w-fit"><CheckCircle size={12} /> Positive</span>;
            case "Negative": return <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full border border-red-500/30 flex items-center gap-1 w-fit"><AlertCircle size={12} /> Negative</span>;
            default: return <span className="px-2 py-1 bg-gray-500/20 text-gray-400 text-xs rounded-full border border-gray-500/30 flex items-center gap-1 w-fit"><HelpCircle size={12} /> Neutral</span>;
        }
    };

    const cleanTopicName = (topic: string) => {
        if (topic === "Unknown") return "Uncategorized";
        const parts = topic.split("_");
        if (parts.length > 1 && !isNaN(parseInt(parts[0]))) {
            return parts.slice(1).join(" ");
        }
        return topic;
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Upload & Progress Section */}
            {processedData.length === 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <GlassCard className="lg:col-span-1 flex flex-col items-center justify-center p-8 border-dashed border-2 border-white/20 hover:border-govtech-blue/50 transition-colors cursor-pointer relative overflow-hidden group">
                        <input
                            type="file"
                            accept=".csv,.xlsx,.xls"
                            onChange={handleFileUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className="bg-govtech-blue/10 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform duration-300">
                            <UploadCloud size={32} className="text-govtech-blue" />
                        </div>
                        <h3 className="text-lg font-bold text-white">Upload Batch Data</h3>
                        <p className="text-sm text-gray-400 text-center mt-2">
                            Drag & drop CSV or Excel files here <br />
                            or click to browse
                        </p>
                        {file && (
                            <div className="mt-4 p-2 bg-white/10 rounded-lg flex items-center gap-2 text-sm text-white">
                                <FileText size={16} />
                                {file.name}
                            </div>
                        )}
                    </GlassCard>

                    <GlassCard className="lg:col-span-2 flex flex-col justify-center items-center text-center p-8">
                        {!file ? (
                            <div className="opacity-50">
                                <BarChart2 size={48} className="mx-auto mb-4 text-gray-500" />
                                <h3 className="text-xl font-bold text-gray-400">Analytics Dashboard</h3>
                                <p className="text-gray-500 mt-2">Upload a file to view batch insights and trends.</p>
                            </div>
                        ) : (
                            isProcessing ? (
                                <div className="flex flex-col items-center gap-4">
                                    <Loader2 size={48} className="text-govtech-blue animate-spin" />
                                    <h3 className="text-xl font-bold text-white">Processing Neural Batch...</h3>
                                    <p className="text-gray-400">Running RoBERTa sentiment & BERTopic modeling.</p>
                                    <p className="text-xs text-digital-gold animate-pulse">This may take 15-30 seconds.</p>
                                </div>
                            ) : (
                                <div className="w-full space-y-6">
                                    <div className="flex flex-col items-center gap-4">
                                        <FileText size={48} className="text-green-400" />
                                        <h3 className="text-xl font-bold text-white">File Ready: {file.name}</h3>
                                        <Button onClick={handleProcess} className="w-64">
                                            Start Comprehensive Analysis
                                        </Button>
                                    </div>
                                </div>
                            )
                        )}
                    </GlassCard>
                </div>
            )}

            {/* Executive Intelligence Report View */}
            {processedData.length > 0 && (
                <div className="space-y-8">
                    {/* Header with Switch File */}
                    <div className="flex justify-between items-center bg-white/5 p-4 rounded-xl border border-white/10 backdrop-blur-sm">
                        <div className="flex items-center gap-2">
                            <FileText className="text-govtech-blue" size={20} />
                            <span className="text-sm text-gray-300 font-mono">{file?.name}</span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => {
                            setFile(null);
                            setProcessedData([]);
                        }} className="text-gray-400 hover:text-white">
                            Analyze Another File
                        </Button>
                    </div>

                    {/* High-Level Metrics */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <GlassCard className="p-6 flex flex-col items-start hover:bg-white/5 transition-colors">
                            <span className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-2">Total Complaints</span>
                            <div className="flex items-end gap-2 w-full">
                                <span className="text-4xl font-bold text-white">{analyticsData.metrics.total}</span>
                                <span className="text-xs text-gray-500 mb-1.5">rows</span>
                            </div>
                        </GlassCard>

                        <GlassCard className="p-6 flex flex-col items-start hover:bg-white/5 transition-colors">
                            <span className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-2">Sentiment Score</span>
                            <div className="flex items-end gap-2 w-full">
                                <span className="text-4xl font-bold text-white">{analyticsData.metrics.sentimentScore}%</span>
                                <span className="text-xs text-emerald-400 mb-1.5">positive</span>
                            </div>
                        </GlassCard>

                        <GlassCard className="p-6 flex flex-col items-start hover:bg-white/5 transition-colors">
                            <span className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-2">Top Critical Topic</span>
                            <div className="w-full">
                                <span className="text-xl font-bold text-digital-gold truncate block" title={analyticsData.metrics.topTopic}>
                                    {analyticsData.metrics.topTopic}
                                </span>
                            </div>
                        </GlassCard>

                        <GlassCard className="p-6 flex flex-col items-start hover:bg-white/5 transition-colors">
                            <span className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-2">Avg. Confidence</span>
                            <div className="flex items-end gap-2 w-full">
                                <span className="text-4xl font-bold text-white">{analyticsData.metrics.avgConfidence}</span>
                                <Activity size={20} className="text-govtech-blue mb-2 ml-auto" />
                            </div>
                        </GlassCard>
                    </div>

                    {/* Visual Layer */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <GlassCard className="p-6">
                            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                <PieChart size={20} className="text-govtech-blue" />
                                Sentiment Distribution
                            </h3>
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RePieChart>
                                        <Pie
                                            data={analyticsData.sentiment}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={80}
                                            outerRadius={110}
                                            paddingAngle={4}
                                            dataKey="value"
                                        >
                                            {analyticsData.sentiment.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#0F172A', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}
                                            itemStyle={{ color: '#fff' }}
                                        />
                                        <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" />
                                    </RePieChart>
                                </ResponsiveContainer>
                            </div>
                        </GlassCard>

                        <GlassCard className="p-6">
                            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                <BarChart2 size={20} className="text-digital-gold" />
                                Emerging Topics
                            </h3>
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={analyticsData.topics} layout="vertical" margin={{ left: 40, right: 20 }}>
                                        <XAxis type="number" hide />
                                        <YAxis dataKey="name" type="category" stroke="#9CA3AF" width={100} tick={{ fontSize: 12 }} interval={0} />
                                        <Tooltip
                                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                            contentStyle={{ backgroundColor: '#0F172A', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}
                                            itemStyle={{ color: '#fff' }}
                                        />
                                        <Bar dataKey="value" fill="#3B82F6" radius={[0, 4, 4, 0]} barSize={20}>
                                            {analyticsData.topics.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#3B82F6' : '#F59E0B'} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </GlassCard>
                    </div>

                    {/* Classified Data Grid */}
                    <GlassCard className="p-6 overflow-hidden">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-white">Classified Data</h3>
                            <Button variant="outline" size="sm" className="gap-2" onClick={downloadReport}>
                                <Download size={14} />
                                Export Report
                            </Button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm text-gray-400">
                                <thead className="bg-white/5 text-gray-200 uppercase text-xs">
                                    <tr>
                                        <th className="px-6 py-4 font-semibold rounded-tl-lg">ID</th>
                                        <th className="px-6 py-4 font-semibold w-1/3">Original Text</th>
                                        <th className="px-6 py-4 font-semibold">Topic</th>
                                        <th className="px-6 py-4 font-semibold">Sentiment</th>
                                        <th className="px-6 py-4 font-semibold rounded-tr-lg">Confidence</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {paginatedData.map((row, idx) => (
                                        <tr key={idx} className="hover:bg-white/5 transition-colors">
                                            <td className="px-6 py-4 font-mono text-gray-500">
                                                #{(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}
                                            </td>
                                            <td className="px-6 py-4 text-white">
                                                <div className="line-clamp-2" title={row.original_text}>
                                                    {row.original_text}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300 whitespace-nowrap">
                                                    {cleanTopicName(row.topic)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                {getSentimentBadge(row.sentiment_label)}
                                            </td>
                                            <td className="px-6 py-4 font-mono text-gray-300">
                                                {row.confidence.toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="flex justify-between items-center mt-6 pt-4 border-t border-white/5">
                                <span className="text-xs text-gray-500">
                                    Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, processedData.length)} of {processedData.length} entries
                                </span>
                                <div className="flex gap-2">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    >
                                        <ChevronLeft size={16} />
                                    </Button>
                                    <div className="flex items-center gap-1 px-2">
                                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                            // Simple pagination logic for now
                                            let p = currentPage;
                                            if (currentPage < 3) p = 3;
                                            if (currentPage > totalPages - 2) p = totalPages - 2;

                                            const pageNum = i + (p - 2);
                                            // Logic adjustment for small totalPages
                                            if (totalPages <= 5) return i + 1;

                                            // If pageNum is out of bounds, skip
                                            if (pageNum < 1 || pageNum > totalPages) return null;

                                            return pageNum;
                                        }).filter(Boolean).map((p) => (
                                            <button
                                                key={p}
                                                onClick={() => setCurrentPage(Number(p))}
                                                className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${currentPage === p
                                                    ? "bg-govtech-blue text-white"
                                                    : "hover:bg-white/10 text-gray-400"
                                                    }`}
                                            >
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    >
                                        <ChevronRight size={16} />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </GlassCard>
                </div>
            )}
        </div>
    );
};
