import os
import gc
from transformers import AutoTokenizer, AutoModelForSequenceClassification, AutoModelForSeq2SeqLM
from sentence_transformers import SentenceTransformer
import nltk

def download_models():
    print("Downloading models to 'models' directory...")
    os.makedirs("models", exist_ok=True)

    # Summarization: DistilBART
    print("Downloading DistilBART...")
    distil_name = "sshleifer/distilbart-cnn-12-6"
    tokenizer = AutoTokenizer.from_pretrained(distil_name)
    tokenizer.save_pretrained(f"models/{distil_name.split('/')[-1]}")
    del tokenizer
    gc.collect()
    
    model = AutoModelForSeq2SeqLM.from_pretrained(distil_name)
    model.save_pretrained(f"models/{distil_name.split('/')[-1]}")
    del model
    gc.collect()

    # Sentiment: RoBERTa
    print("Downloading RoBERTa...")
    roberta_name = "cardiffnlp/twitter-roberta-base-sentiment"
    tokenizer = AutoTokenizer.from_pretrained(roberta_name)
    tokenizer.save_pretrained("models/twitter-roberta-base-sentiment")
    del tokenizer
    gc.collect()

    model = AutoModelForSequenceClassification.from_pretrained(roberta_name)
    model.save_pretrained("models/twitter-roberta-base-sentiment")
    del model
    gc.collect()

    # Topic Modeling
    print("Downloading SentenceTransformer for BERTopic...")
    st_model = SentenceTransformer("all-MiniLM-L6-v2")
    st_model.save("models/all-MiniLM-L6-v2")
    del st_model
    gc.collect()

    # VADER Lexicon
    print("Downloading VADER lexicon...")
    nltk.download('vader_lexicon')
    gc.collect()

    print("Models downloaded.")

if __name__ == "__main__":
    download_models()
