# NLCIS (Natural Language Criminal Investigation System)

> **Advanced AI-Powered Intelligence Analysis Platform**

NLCIS is a state-of-the-art analytical platform designed to revolutionize how law enforcement and government agencies process textual intelligence. By leveraging cutting-edge Natural Language Processing (NLP) models, NLCIS transforms raw complaints and reports into actionable insights through real-time sentiment analysis, summarization, and topic modeling.

##  Key Features

-   **Real-Time Analysis**: Instant processing of individual reports with immediate feedback on sentiment and key topics.
-   **Intelligent Batch Processing**: Upload large datasets (CSV/Excel) for bulk analysis. The system automatically normalizes messy data, handles missing values, and generates comprehensive quality reports.
-   **Advanced NLP Pipeline**:
    -   **Summarization**: DistilBART (CNN-12-6) for rapid, coherent executive summaries.
    -   **Sentiment Analysis**: Hybrid approach using RoBERTa (Transformer) and VADER for high-accuracy emotion detection.
    -   **Topic Modeling**: BERTopic density-based clustering to uncover hidden trends in data.
    -   **Multilingual Support**: Automatic translation to English for standardized analysis.
-   **Modern Dashboard**: A futuristic, glassmorphic UI built with Next.js and Tailwind CSS for data visualization.

---

##  Technology Stack

### Frontend
-   **Framework**: Next.js 16 (App Router)
-   **Language**: TypeScript
-   **Styling**: Tailwind CSS, Framer Motion (Animations)
-   **Visualization**: Recharts

### Backend
-   **Framework**: FastAPI (Python)
-   **ML Libraries**: PyTorch, Hugging Face Transformers, BERTopic, NLTK, Scikit-learn
-   **Data Processing**: Pandas, NumPy

### Infrastructure
-   **Containerization**: Docker & Docker Compose
-   **Reverse Proxy**: Caddy (HTTPS/SSL termination)

---

##  Prerequisites

To run NLCIS locally, ensure your system meets the following requirements:

-   **Docker** and **Docker Compose** installed.
-   **RAM**: Minimum 8GB recommended (due to loading active ML models into memory).
-   **Disk Space**: ~5GB free space for model weights and container images.

---

##  Quick Start (Docker)

The recommended way to run the application is via Docker Compose.

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/your-username/nlcis.git
    cd nlcis
    ```

2.  **Start the Application**
    ```bash
    docker compose up --build
    ```
    *Note: The first run will take several minutes as it downloads the required machine learning models (DistilBART, RoBERTa).*

3.  **Access the System**
    -   **Universal Access**: [http://localhost](http://localhost) or `https://<YOUR-SERVER-IP>` (Internal SSL)
    -   **Azure Demo**: `https://nlcis-project-2025.koreacentral.cloudapp.azure.com` (Valid SSL)
    -   **Backend API**: [http://localhost/api/docs](http://localhost/api/docs)

---

##  Local Development

If you prefer to run services individually for development:

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
python main.py
```
*The backend runs on `http://localhost:8000`.*

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
*The frontend runs on `http://localhost:3000`.*

---

##  API Endpoints

The backend provides full Swagger documentation at `/docs`.

-   `POST /analyze`: Submit a single text string for analysis.
-   `POST /analyze_batch`: Upload a CSV/Excel file for bulk processing.

---

##  License

This project is proprietary and intended for authorized use only.
