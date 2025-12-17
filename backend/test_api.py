import requests
import json
import sys

def test_analyze():
    url = "http://localhost:8000/analyze"
    payload = {
        "text": "The customer service was extremely helpful and resolved my issue immediately. However, the product quality was slightly disappointing given the price.",
        "language": "en"
    }
    
    print(f"Testing {url}...")
    try:
        response = requests.post(url, json=payload)
        response.raise_for_status()
        data = response.json()
        
        print("\nResponse Received:")
        print(json.dumps(data, indent=2))
        
        # Assertions
        assert "summary" in data, "Missing 'summary' field"
        assert "sentiment_label" in data, "Missing 'sentiment_label' field"
        assert "topic" in data, "Missing 'topic' field"
        assert len(data["summary"]) > 0, "Summary is empty"
        
        print("\n✅ Verification Successful: API structure is correct.")
        
    except requests.exceptions.ConnectionError:
        print("\n❌ Error: Could not connect to backend. Is it running?")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Verification Failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    test_analyze()
