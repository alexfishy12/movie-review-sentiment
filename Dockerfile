# One container: the FastAPI server serves both the web UI and the /predict API.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app

# CPU-only PyTorch keeps the image far smaller than the default CUDA build.
RUN pip install --index-url https://download.pytorch.org/whl/cpu torch
COPY python/requirements.txt python/requirements.txt
RUN pip install -r python/requirements.txt

# python/ holds app.py and, if you have it, the fine-tuned model (new_finetuned_model.sav).
# Without the model, pass MODEL_NAME at run time to load a Hugging Face model instead.
COPY python python
COPY web web

RUN useradd --create-home --uid 10001 app && chown -R app /app
USER app

EXPOSE 3000
CMD ["python", "python/app.py"]
