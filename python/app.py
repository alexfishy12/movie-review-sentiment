"""Movie Review Sentiment API.

Serves the web UI and a /predict endpoint backed by a fine-tuned BERT classifier.

The model is loaded from one of:
  MODEL_PATH  a joblib file holding (model, tokenizer), as saved by the training notebook
              (default: new_finetuned_model.sav next to this file)
  MODEL_NAME  a Hugging Face model id or local directory for a sequence-classification model
              with labels [negative, positive], used when MODEL_PATH doesn't exist
"""
import logging
import os
from pathlib import Path

import torch
from fastapi import FastAPI, Form
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

log = logging.getLogger("movie-review-sentiment")
logging.basicConfig(level=logging.INFO)

HERE = Path(__file__).resolve().parent
MODEL_PATH = Path(os.environ.get("MODEL_PATH", HERE / "new_finetuned_model.sav"))
MODEL_NAME = os.environ.get("MODEL_NAME", "")
WEB_DIR = Path(os.environ.get("WEB_DIR", HERE.parent / "web"))
LABELS = ["negative", "positive"]
MAX_TOKENS = 512  # BERT's input limit
MAX_CHARS = 5000

model = None
tokenizer = None
load_error = None


def load_model():
    """Load the classifier once at startup; remember why if it can't be loaded."""
    global model, tokenizer, load_error
    try:
        if MODEL_PATH.exists():
            import joblib

            model, tokenizer = joblib.load(MODEL_PATH)
            log.info("Loaded model from %s", MODEL_PATH)
        elif MODEL_NAME:
            from transformers import AutoModelForSequenceClassification, AutoTokenizer

            tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
            model = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME)
            log.info("Loaded model %s", MODEL_NAME)
        else:
            load_error = "No model found. Set MODEL_PATH to the fine-tuned model file, or MODEL_NAME to a Hugging Face model."
            log.warning(load_error)
            return
        model.to("cpu")
        model.eval()
    except Exception as exc:  # keep serving the UI even if the model is broken
        load_error = f"The model couldn't be loaded: {exc}"
        log.exception("Model load failed")


load_model()
app = FastAPI(title="Movie Review Sentiment")


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.post("/predict")
def predict(review_text: str = Form(...)):
    if model is None:
        return JSONResponse(status_code=503, content={"error": load_error or "The model isn't loaded."})

    text = review_text.strip()[:MAX_CHARS]
    if not text:
        return JSONResponse(status_code=400, content={"error": "The review is empty."})

    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=MAX_TOKENS)
    with torch.no_grad():
        logits = model(**inputs).logits
    probabilities = torch.softmax(logits, dim=1)[0].tolist()
    best = int(torch.argmax(logits, dim=1))

    return {
        "label": LABELS[best],
        "probabilities": {label: round(p, 4) for label, p in zip(LABELS, probabilities)},
        "truncated": inputs["input_ids"].shape[1] >= MAX_TOKENS,
    }


# The UI is served from the same origin, so the browser needs no CORS rules.
if WEB_DIR.is_dir():
    app.mount("/", StaticFiles(directory=WEB_DIR, html=True), name="web")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", "3000")))
