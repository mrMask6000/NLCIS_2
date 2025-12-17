from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import os
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification, AutoModelForSeq2SeqLM
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from bertopic import BERTopic
from deep_translator import GoogleTranslator
import scipy.special
import numpy as np
import pandas as pd
import io

# Initialize FastAPI app
app = FastAPI(title="NLCIS Backend")

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model cache
models = {}

# Dummy data for cold-start/fallback topic modeling
DUMMY_COMPLAINTS = [
    "The service was absolutely terrible and the staff was rude.",
    "I am very happy with the product.",
    "The delivery was late and the package was damaged.",
    "I have a billing issue.",
    "The website is slow.",
    "Customer support was very helpful.",
    "I received the wrong item.",
    "Quality is poor.",
    "Shipping was fast.",
    "Login failed.",
    "Refund process slow.",
    "Great value.",
    "Confusing instructions.",
    "Cancel subscription.",
    "App crashes.",
    "Friendly staff.",
    "Overcharged.",
    "Stopped working.",
    "Highly recommend.",
    "Slow response."
]

class AnalysisRequest(BaseModel):
    text: str
    language: str

class DataNormalizationService:
    """
    Standardizes input dataframes by mapping columns to expected schema.
    """
    
    TARGET_COLUMNS = {
        'text': ["review", "complaint", "body", "content", "narrative", "feedback", "desc", "text", "issue", "comment", "problem"],
        'id': ["id", "no", "ticket", "reference", "ref", "complaint_id"],
        'language': ["lang", "locale", "dialect", "language"]
    }

    @classmethod
    def normalize(cls, df: pd.DataFrame) -> tuple[List[Dict[str, Any]], Dict[str, Any]]:
        """
        Normalize the dataframe.
        Returns:
            - List of cleaned dictionaries [{'id': ..., 'text': ..., 'language': ...}]
            - Data Quality Report dictionary
        """
        
        report = {
            "total_rows": len(df),
            "valid_rows": 0,
            "missing_text_dropped": 0,
            "columns_mapped": {}
        }
        
        return cleaned_data, report

        
        # Column mapping logic
        column_map = {}
        df_cols_lower = {c.lower(): c for c in df.columns}
        
        # Determine mapping
        for target, aliases in cls.TARGET_COLUMNS.items():
            mapped_col = None
            # Check exact or partial match in aliases
            for alias in aliases:
                # Direct match check
                if alias in df_cols_lower:
                    mapped_col = df_cols_lower[alias]
                    break
                # Inner match check (e.g., "Customer Complaint" matches "complaint")
                for col_name in df.columns:
                    if alias in col_name.lower():
                        mapped_col = col_name
                        break
                if mapped_col:
                    break
            
            if mapped_col:
                column_map[target] = mapped_col
                report["columns_mapped"][mapped_col] = target

        # If 'text' column not found, try fallback to first string column
        if 'text' not in column_map:
            for col in df.columns:
                if df[col].dtype == object and df[col].apply(lambda x: isinstance(x, str)).all():
                    column_map['text'] = col
                    report["columns_mapped"][col] = 'text (fallback)'
                    break
            
            # If still not found, fallback to first column generally (last resort)
            if 'text' not in column_map and len(df.columns) > 0:
                 column_map['text'] = df.columns[0]
                 report["columns_mapped"][df.columns[0]] = 'text (last resort)'

        if 'text' not in column_map:
            raise ValueError("Could not detect a text column for analysis.")

            raise ValueError("Could not detect a text column for analysis.")

        cleaned_data = []
        
        for idx, row in df.iterrows():
            # Extract Text
            raw_text = row.get(column_map.get('text'))
            
            # Text Validation
            if pd.isna(raw_text) or str(raw_text).strip() == "":
                report["missing_text_dropped"] += 1
                continue
            
            # Extract ID or generate one
            row_id = f"Batch_{idx+1:03d}"
            if 'id' in column_map:
                val = row.get(column_map['id'])
                if not pd.isna(val) and str(val).strip() != "":
                    row_id = str(val)
            
            # Extract Language or default
            lang = "English"
            if 'language' in column_map:
                val = row.get(column_map['language'])
                if not pd.isna(val) and str(val).strip() != "":
                    lang = str(val)

            cleaned_data.append({
                "id": row_id,
                "text": str(raw_text),
                "language": lang
            })

        report["valid_rows"] = len(cleaned_data)
        
        return cleaned_data, report


@app.on_event("startup")
async def load_models():
    print("Initializing NLP models...")
    
    # Define paths
    distil_name = "sshleifer/distilbart-cnn-12-6"
    roberta_path = "models/twitter-roberta-base-sentiment"
    embedding_model_path = "models/all-MiniLM-L6-v2"
    
    # Check if local models exist, otherwise use Hugging Face IDs
    # Simplification: For DistilBART we assume autodownload or local 'models/distilbart' if we implemented it.
    # But user instruction was simple substitution. We will trust auto-download for now or local check if we update download_models.py
    
    # Summarization
    models["sum_tokenizer"] = AutoTokenizer.from_pretrained(distil_name)
    models["sum_model"] = AutoModelForSeq2SeqLM.from_pretrained(distil_name)
    
    # Sentiment (VADER)
    models["vader"] = SentimentIntensityAnalyzer()
    
    # Sentiment (RoBERTa)
    if not os.path.exists(roberta_path):
         print("Downloading RoBERTa...")
         roberta_path = "cardiffnlp/twitter-roberta-base-sentiment"

    models["roberta_tokenizer"] = AutoTokenizer.from_pretrained(roberta_path)
    models["roberta_model"] = AutoModelForSequenceClassification.from_pretrained(roberta_path)
    
    # Topic Modeling
    if not os.path.exists(embedding_model_path):
        embedding_model_path = "all-MiniLM-L6-v2"
        
    # Initialize BERTopic globally to avoid reloading embeddings
    models["topic_model"] = BERTopic(embedding_model=embedding_model_path, min_topic_size=2)

    print("All models loaded successfully.")

@app.post("/analyze")
async def analyze_complaint(request: AnalysisRequest):
    try:
        original_text = request.text
        language = request.language
        text_to_process = original_text

        if language.lower() != "english":
            try:
                translator = GoogleTranslator(source='auto', target='en')
                translated_text = translator.translate(original_text)
                text_to_process = translated_text
            except Exception as e:
                print(f"Translation error: {e}")
                pass

        # Summarization
        inputs = models["sum_tokenizer"](text_to_process, truncation=True, padding="longest", return_tensors="pt")
        summary_ids = models["sum_model"].generate(**inputs, max_length=60, min_length=10)
        summary = models["sum_tokenizer"].decode(summary_ids[0], skip_special_tokens=True)

        # Sentiment Analysis
        vader_analyzer = models["vader"]
        vader_score = vader_analyzer.polarity_scores(text_to_process)['compound']

        roberta_tokenizer = models["roberta_tokenizer"]
        roberta_model = models["roberta_model"]
        
        encoded_input = roberta_tokenizer(text_to_process, return_tensors='pt')
        with torch.no_grad():
            output = roberta_model(**encoded_input)
        
        scores = output[0][0].detach().numpy()
        scores = scipy.special.softmax(scores)
        labels = ["Negative", "Neutral", "Positive"]
        sentiment_label = labels[np.argmax(scores)]

        # Topic Extraction
        topic_model = models["topic_model"]

        docs = DUMMY_COMPLAINTS + [text_to_process]
        
        # Fit on the fly
        topics, probs = topic_model.fit_transform(docs)
        
        user_topic_id = topics[-1]
        topic_info = topic_model.get_topic_info(user_topic_id)
        if not topic_info.empty:
            topic_name = topic_info['Name'].values[0]
        else:
            topic_name = "Unknown"

        return {
            "original_text": original_text,
            "translated_text": translated_text,
            "summary": summary,
            "sentiment_label": sentiment_label,
            "vader_score": vader_score,
            "topic": topic_name
        }

    except Exception as e:
        import traceback
        traceback.print_exc()
        # Be careful not to leak stack traces in prod, but helpful for debugging
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze_batch")
async def analyze_batch(file: UploadFile = File(...)):
    print(f"Received batch file: {file.filename}")
    try:
        contents = await file.read()
        
        # Load DataFrame
        if file.filename.endswith('.csv'):
            try:
                df = pd.read_csv(io.BytesIO(contents))
            except Exception:
                # Try with different encoding if default utf-8 fails
                df = pd.read_csv(io.BytesIO(contents), encoding='latin-1')
        elif file.filename.endswith(('.xls', '.xlsx')):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            raise HTTPException(status_code=400, detail="Invalid file format. Please upload CSV or Excel.")

        if df.empty:
            raise HTTPException(status_code=400, detail="File is empty.")

        # --- INTELLIGENT DATA CONVERTER ---
        # Normalize Data
        try:
            clean_rows, report = DataNormalizationService.normalize(df.head(50)) # Limit to 50 for processing speed
        except ValueError as ve:
             raise HTTPException(status_code=400, detail=str(ve))
        
        print(f"Data Normalized. Report: {report}")

        if not clean_rows:
            raise HTTPException(status_code=400, detail="No valid text rows found in file.")

        # --- AI PROCESSING PIPELINE ---
        
        texts = [row['text'] for row in clean_rows]
        
        processed_results = []
        sentiment_counts = {"Positive": 0, "Neutral": 0, "Negative": 0}
        total_confidence = 0

        # Pre-load Models FROM GLOBAL
        vader_analyzer = models["vader"]
        roberta_tokenizer = models["roberta_tokenizer"]
        roberta_model = models["roberta_model"]
        topic_model = models["topic_model"] # REUSE GLOBAL
        labels = ["Negative", "Neutral", "Positive"]
        
        # 1. Topic Modeling (Batch)
        # Inject dummies if low volume to ensure topic model works
        docs_for_topic = texts
        if len(texts) < 15:
             dummy_complaints = [
                "The service was terrible.", "Great product.", "Fast delivery.", "Billing error.",
                "Website slow.", "Helpful support.", "Wrong item.", "Poor quality.", "Log in failed.",
                "Refund delayed.", "Good value.", "Confusing instructions.", "Cancel subscription.",
                "App crash.", "Friendly staff."
            ]
             docs_for_topic = dummy_complaints + texts
        
        # Use existing global instance
        topics, probs = topic_model.fit_transform(docs_for_topic)
        
        # Slice topics back to user data
        if len(texts) < 15:
             user_topics = topics[-len(texts):]
        else:
             user_topics = topics
        
        topic_info_df = topic_model.get_topic_info()
        topic_map = dict(zip(topic_info_df['Topic'], topic_info_df['Name']))

        # 2. Iterate for Sentiment & Assembly
        for i, row in enumerate(clean_rows):
            text = row['text']
            
            # Sentiment (RoBERTa)
            encoded_input = roberta_tokenizer(text, return_tensors='pt', truncation=True, max_length=512)
            with torch.no_grad():
                output = roberta_model(**encoded_input)
            
            scores = output[0][0].detach().numpy()
            scores = scipy.special.softmax(scores)
            sentiment_idx = np.argmax(scores)
            sentiment_label = labels[sentiment_idx]
            confidence = float(scores[sentiment_idx])
            
            # Sentiment (VADER) for score parity
            vader_score = vader_analyzer.polarity_scores(text)['compound']

            # Update Stats
            sentiment_counts[sentiment_label] += 1
            total_confidence += confidence
            
            # Topic Name
            t_id = user_topics[i]
            t_name = topic_map.get(t_id, "Unknown")

            processed_results.append({
                "id": row['id'], 
                "original_text": text,
                "translated_text": text,
                "summary": "N/A",
                "sentiment_label": sentiment_label,
                "vader_score": vader_score,
                "confidence": confidence,
                "topic": t_name
            })

        # Aggregation
        total = len(processed_results)
        avg_confidence = total_confidence / total if total > 0 else 0
        
        # Find Top Topic
        topic_counts = {}
        for r in processed_results:
            t = r['topic']
            # clean name logic (e.g. "0_delivery_late" -> "delivery")
            clean_t = t
            parts = t.split("_")
            if len(parts) > 1 and parts[0].lstrip('-').isdigit():
                 clean_t = parts[1]
            topic_counts[clean_t] = topic_counts.get(clean_t, 0) + 1
        
        top_topic = max(topic_counts, key=topic_counts.get) if topic_counts else "N/A"

        return {
            "status": "success",
            "summary_stats": {
                "total": total,
                "sentiment_distribution": sentiment_counts,
                "top_topic": top_topic,
                "avg_confidence": avg_confidence
            },
            "data_quality_report": report, # New field
            "rows": processed_results
        }

    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Batch processing error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
