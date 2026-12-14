# Currency Converter

A real-time currency converter web application.

## 🌐 Live Website

👉 [**Open Currency Exchanger**](https://nevuro.github.io/currency-exchange/)

## Features

- Convert between 150+ world currencies
- Real-time exchange rates from `open.er-api.com`
- Flag icons displayed next to currency selectors
- Swap currencies button
- Number formatting with commas
- Exchange rate caching for performance

## Project Structure

```
currency exchange/
├── index.html          # Main HTML file
├── readme.md           # This file
├── public/
│   └── logo.ico        # Project icon
├── static/
│   ├── css/
│   │   └── style.css   # Styles (Poppins font, dark theme)
│   └── js/
│       ├── country-list.js   # Currency code to country code mapping
│       ├── rates-fallback.js # Offline rate snapshot (used only if the API is unreachable)
│       └── script.js         # Conversion logic and UI interactions
```

## How It Works

1. User enters an amount and selects "From" and "To" currencies
2. `script.js` fetches exchange rates from `https://open.er-api.com/v6/latest/{baseCurrency}`
3. Rates are cached for an hour to reduce API calls
4. Conversion is calculated and displayed in real-time, with the rate's fetch
   time shown underneath it
5. If the rate service cannot be reached, `rates-fallback.js` is used and the
   page says it is an offline snapshot with its date; if that is missing too,
   the field is cleared instead of leaving an old number on screen
6. Flag images update based on selected currency codes, and are hidden when
   `flagsapi.com` cannot serve them

`index.html` loads the CSS and JS with a `?v=` query string. Bump that date
(`?v=20261214`) on each deploy so a browser cannot pair an old `script.js` with
a new `country-list.js`.

## Running

Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
