# Movie Review Sentiment

Paste a movie review and a fine-tuned BERT model tells you whether it's positive or negative, and how sure it is.

![The Movie Review Sentiment page with a review scored 97.6% positive](docs/screenshot.png)

This is a modernized version of a graduate class project from CPS 5801 (Advanced Artificial Intelligence) at Kean University. The original coursework is preserved unchanged at [MovieReviewSentimentNLP](https://github.com/alexfishy12/MovieReviewSentimentNLP).

<details>
<summary>Table of Contents</summary>

1. [Features](#features)
2. [How It Works](#how-it-works)
3. [Results](#results)
4. [Technologies](#technologies)
5. [Run It Locally](#run-it-locally)
6. [What Changed From the Class Project](#what-changed-from-the-class-project)
7. [Team](#team)
8. [Contact](#contact)

</details>

## Features
- **Instant sentiment**: positive or negative, with the model's confidence and both probabilities on a two-sided meter.
- **Sample reviews** to try with one click, and <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to submit.
- **Handles long reviews**: input is truncated to BERT's 512-token limit instead of failing.
- **Clear errors**: a friendly message when the model isn't loaded or the server is unreachable.
- **Light and dark themes** that follow the visitor's system setting; responsive down to phone width.
- **One container**: the FastAPI server serves both the page and the API.

## How It Works
1. **Tokenize**: the review is split into WordPiece tokens.
2. **Encode**: `bert-base-cased` reads every token in the context of the others.
3. **Classify**: a two-class head turns BERT's output into negative and positive probabilities.

The model was fine-tuned in [`python/MovieReviewSentimentAnalysis.ipynb`](python/MovieReviewSentimentAnalysis.ipynb) on the 50,000-review IMDB Movie Reviews dataset: 5 epochs, batch size 8, learning rate 5e-5. The full write-up is in the [research paper](web/_documents/Classifying_Movie_Reviews_with_Deep_Learning_Neural_Networks.pdf).

## Results
On 10,000 held-out test reviews:

| Accuracy | Precision | Recall |
|---|---|---|
| 92.8% | 93.4% | 92.2% |

|  | Predicted negative | Predicted positive |
|---|---|---|
| **Actually negative** | 4,664 | 329 |
| **Actually positive** | 389 | 4,618 |

## Technologies
- **Model**: PyTorch, Hugging Face Transformers, BERT (`bert-base-cased`)
- **API**: Python, FastAPI, Uvicorn
- **Front end**: HTML, CSS and vanilla JavaScript (no frameworks)
- **Deployment**: Docker

## Run It Locally
The fine-tuned model (`new_finetuned_model.sav`, a joblib file holding the model and tokenizer) is too large for git and isn't included. Either:

- **Use the original model**: train it with the notebook (or use your saved copy), put it at `python/new_finetuned_model.sav`, then:
  ```bash
  docker compose up --build
  ```
- **Or try it with any Hugging Face classifier** whose labels are `[negative, positive]`:
  ```bash
  MODEL_NAME=<huggingface-model-id> docker compose up --build
  ```

Then open http://localhost:3000. Without Docker: `pip install torch -r python/requirements.txt`, then `python python/app.py`.

| Variable | Default | Purpose |
|---|---|---|
| `MODEL_PATH` | `python/new_finetuned_model.sav` | The fine-tuned model file |
| `MODEL_NAME` | (none) | A Hugging Face model id or folder, used when `MODEL_PATH` doesn't exist |
| `PORT` | `3000` | The port the server listens on |

`GET /health` reports whether the model is loaded. `POST /predict` takes form field `review_text` and returns `{"label", "probabilities", "truncated"}`.

## What Changed From the Class Project
- New interface, rebuilt from scratch without jQuery or the original theme.
- Fixed a bug where results and errors from one request carried over into the next.
- Reviews longer than 512 tokens no longer crash the model.
- Removed the `cgi` import, which newer Python versions no longer include.
- One container instead of two, running as a non-root user, with a CPU-only PyTorch build.

## Team
Alexander Fisher, Matthew Fernandez and Nicholas Moffa. Advised by Kuan Huang, Ph.D.

## Contact
- Alexander J. Fisher - alexfisher0330@gmail.com
- LinkedIn - www.linkedin.com/in/alexjfisher
