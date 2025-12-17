import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

export interface AnalysisResponse {
    original_text: string;
    translated_text: string;
    summary: string;
    sentiment_label: string;
    vader_score: number;
    topic: string;
}

export const analyzeComplaint = async (text: string, language: string): Promise<AnalysisResponse> => {
    const response = await api.post<AnalysisResponse>("/analyze", { text, language });
    return response.data;
};
