// Movie Review Sentiment: front end.
// Sends the review to the API's /predict endpoint and shows the result.
// Set window.API_BASE before this script loads to call an API on another origin.
(() => {
  const API_BASE = (window.API_BASE || "").replace(/\/$/, "");

  const SAMPLES = {
    pos: "An absolute triumph. The performances are heartfelt, the score swells at exactly the right moments, and the final scene left the whole theater in tears. I can't wait to watch it again.",
    neg: "Two and a half hours I will never get back. The plot makes no sense, the dialogue is wooden, and the twist is visible from the opening credits. Skip it.",
    mixed: "The visuals are stunning and the lead gives it everything, but the story loses its way in the second half and the ending feels rushed.",
  };

  const form = document.getElementById("analyzer");
  const review = document.getElementById("review");
  const count = document.getElementById("count");
  const submit = document.getElementById("submit");
  const result = document.getElementById("result");
  const verdict = document.getElementById("verdict");
  const confidence = document.getElementById("confidence");
  const meter = document.getElementById("meter");
  const meterFill = document.getElementById("meter-fill");
  const pNeg = document.getElementById("p-neg");
  const pPos = document.getElementById("p-pos");
  const notice = document.getElementById("notice");

  const pct = (x) => `${(x * 100).toFixed(1)}%`;

  function updateCount() {
    count.textContent = review.value.length.toLocaleString();
  }

  function showNotice(message) {
    notice.textContent = message;
    notice.hidden = false;
    result.hidden = true;
  }

  function setLoading(isLoading) {
    submit.disabled = isLoading;
    submit.classList.toggle("loading", isLoading);
    submit.querySelector(".btn-label").textContent = isLoading ? "Analyzing…" : "Analyze sentiment";
  }

  function showResult({ label, probabilities }) {
    const positive = probabilities.positive;
    const negative = probabilities.negative;
    const isPos = label === "positive";
    const winner = isPos ? positive : negative;

    verdict.textContent = isPos ? "Positive" : "Negative";
    verdict.className = `verdict ${isPos ? "is-pos" : "is-neg"}`;
    confidence.textContent = (winner * 100).toFixed(1);
    pNeg.textContent = pct(negative);
    pPos.textContent = pct(positive);

    // The bar grows from the center toward the winning side.
    const half = Math.abs(positive - 0.5) * 100; // 0..50 (% of the bar)
    meterFill.style.background = isPos ? "var(--pos)" : "var(--neg)";
    meterFill.style.width = "0";
    meterFill.style.left = "50%";
    meter.setAttribute("aria-label", `Negative ${pct(negative)}, positive ${pct(positive)}`);

    notice.hidden = true;
    result.hidden = false;
    requestAnimationFrame(() => {
      meterFill.style.width = `${half}%`;
      meterFill.style.left = isPos ? "50%" : `${50 - half}%`;
    });
  }

  async function analyze(event) {
    event.preventDefault();
    const text = review.value.trim();
    if (!text) {
      showNotice("Type or paste a review first.");
      review.focus();
      return;
    }

    setLoading(true);
    try {
      const body = new FormData();
      body.append("review_text", text);
      const response = await fetch(`${API_BASE}/predict`, { method: "POST", body });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        showNotice(data.error || `The server answered with an error (${response.status}). Try again in a moment.`);
        return;
      }
      showResult(data);
    } catch {
      showNotice("The model server isn't reachable right now. This demo needs its API running; see the README on GitHub.");
    } finally {
      setLoading(false);
    }
  }

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      review.value = SAMPLES[chip.dataset.sample];
      updateCount();
      review.focus();
    });
  });

  review.addEventListener("input", updateCount);
  review.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) form.requestSubmit();
  });
  form.addEventListener("submit", analyze);
  updateCount();
})();
