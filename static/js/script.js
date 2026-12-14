const fromCurrency = document.querySelector("#from-currency");
const toCurrency = document.querySelector("#to-currency");
const amountInput = document.querySelector("#amount");
const exchangeRateTxt = document.querySelector("#exchange-rate");
const rateMeta = document.querySelector("#rate-meta");
const swapBtn = document.querySelector("#swap-btn");
const fromFlag = document.querySelector("#from-flag");
const toFlag = document.querySelector("#to-flag");

// Cached rates older than this are fetched again.
const CACHE_TTL_MS = 60 * 60 * 1000;

// base currency -> { rates, fetchedAt, source: "live" | "fallback" }
let rateCache = {};

// Guards against an older response overwriting a newer one while typing.
let requestId = 0;

// Helper function to format numbers with commas (e.g., 1234567.89 -> 1,234,567.89)
function formatNumberWithCommas(num) {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2
  }).format(num);
}

function formatTimestamp(ms) {
  return new Date(ms).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Populate dropdown options
for (let currencyCode in countryList) {
  let selectedFrom = currencyCode === "USD" ? "selected" : "";
  let selectedTo = currencyCode === "EGP" ? "selected" : "";

  let optionTagFrom = `<option value="${currencyCode}" ${selectedFrom}>${currencyCode}</option>`;
  let optionTagTo = `<option value="${currencyCode}" ${selectedTo}>${currencyCode}</option>`;

  fromCurrency.insertAdjacentHTML("beforeend", optionTagFrom);
  toCurrency.insertAdjacentHTML("beforeend", optionTagTo);
}

// Update flag based on selected currency. flagsapi.com is a third party: when
// it is blocked or the flag is missing, hide the image instead of leaving a
// broken icon next to the select.
function updateFlag(element, flagImg) {
  const code = element.value;
  const countryCode = countryList[code];

  flagImg.onload = () => { flagImg.style.visibility = "visible"; };
  flagImg.onerror = () => { flagImg.style.visibility = "hidden"; };

  if (!countryCode) {
    flagImg.style.visibility = "hidden";
    return;
  }

  flagImg.style.visibility = "visible";
  flagImg.src = `https://flagsapi.com/${countryCode}/flat/64.png`;
}

// Bundled snapshot, rebased from USD to the requested base currency.
function fallbackRatesFor(baseCurrency) {
  if (typeof FALLBACK_RATES === "undefined") return null;

  const usdRates = FALLBACK_RATES.rates;
  const baseRate = usdRates[baseCurrency];
  if (!baseRate) return null;

  const rates = {};
  for (const [code, value] of Object.entries(usdRates)) {
    rates[code] = value / baseRate;
  }
  return rates;
}

// Fetch exchange rates: cache for an hour, then the live API, then the
// bundled snapshot. Returns { rates, fetchedAt, source } or null when there is
// nothing trustworthy to show.
async function fetchRates(baseCurrency) {
  const cached = rateCache[baseCurrency];
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  try {
    const url = `https://open.er-api.com/v6/latest/${baseCurrency}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Rate service returned HTTP ${response.status}`);
    }

    const result = await response.json();
    if (result.result !== "success" || !result.rates) {
      throw new Error("Rate service returned no rates");
    }

    const entry = { rates: result.rates, fetchedAt: Date.now(), source: "live" };
    rateCache[baseCurrency] = entry;
    return entry;
  } catch (error) {
    const fallbackRates = fallbackRatesFor(baseCurrency);
    if (fallbackRates) {
      const entry = { rates: fallbackRates, fetchedAt: null, source: "fallback" };
      rateCache[baseCurrency] = entry;
      return entry;
    }
    return null;
  }
}

function showRateUnavailable() {
  exchangeRateTxt.innerText = "Rates unavailable.";
  rateMeta.innerText = "Could not reach the rate service. No rate is shown rather than a stale one.";
  rateMeta.classList.add("rate-meta-error");
}

function showRateMeta(entry, baseCurrency, targetCurrency) {
  rateMeta.classList.remove("rate-meta-error");

  if (entry.source === "fallback") {
    rateMeta.innerText =
      `Offline snapshot from ${FALLBACK_RATES.asOf} - live rates unavailable, these may be out of date.`;
    return;
  }

  const unitRate = formatNumberWithCommas(entry.rates[targetCurrency]);
  rateMeta.innerText =
    `1 ${baseCurrency} = ${unitRate} ${targetCurrency} - rate from ${formatTimestamp(entry.fetchedAt)}`;
}

// Perform instant calculation with comma formatting
async function calculateExchange() {
  const currentRequest = ++requestId;

  let rawAmount = amountInput.value.replace(/,/g, ''); // strip commas for calculation
  let amountVal = parseFloat(rawAmount);

  if (isNaN(amountVal) || amountVal <= 0) {
    exchangeRateTxt.innerText = "Please enter a valid amount.";
    rateMeta.innerText = "";
    rateMeta.classList.remove("rate-meta-error");
    return;
  }

  const baseCurrency = fromCurrency.value;
  const targetCurrency = toCurrency.value;

  const entry = await fetchRates(baseCurrency);

  // A newer keystroke already started another calculation; drop this result.
  if (currentRequest !== requestId) return;

  if (!entry || !entry.rates[targetCurrency]) {
    showRateUnavailable();
    return;
  }

  const rate = entry.rates[targetCurrency];
  const totalExRate = amountVal * rate;

  const formattedAmount = formatNumberWithCommas(amountVal);
  const formattedTotal = formatNumberWithCommas(totalExRate);

  exchangeRateTxt.innerText = `${formattedAmount} ${baseCurrency} = ${formattedTotal} ${targetCurrency}`;
  showRateMeta(entry, baseCurrency, targetCurrency);
}

// --- Instant Event Listeners ---

amountInput.addEventListener("input", calculateExchange);

fromCurrency.addEventListener("change", (e) => {
  updateFlag(e.target, fromFlag);
  calculateExchange();
});

toCurrency.addEventListener("change", (e) => {
  updateFlag(e.target, toFlag);
  calculateExchange();
});

swapBtn.addEventListener("click", () => {
  let tempCode = fromCurrency.value;
  fromCurrency.value = toCurrency.value;
  toCurrency.value = tempCode;

  updateFlag(fromCurrency, fromFlag);
  updateFlag(toCurrency, toFlag);
  calculateExchange();
});

window.addEventListener("load", () => {
  updateFlag(fromCurrency, fromFlag);
  updateFlag(toCurrency, toFlag);
  calculateExchange();
});
