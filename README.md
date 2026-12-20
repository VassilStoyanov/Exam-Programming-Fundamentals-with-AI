# LeadPredictor

LeadPredictor is an interactive lead generation calculator. It calculates the customers, leads, and prospects required to achieve a revenue target, updating the forecast as campaign inputs change. Its Chart.js monthly chart illustrates cumulative progress uniformly across the selected campaign months; it is not a statistically validated prediction model.

The calculator supports USD, EUR, and BGN display formatting. Currency selection does not convert values or apply exchange rates.
The interface is available in English and Bulgarian, with numbers, percentages, dates, and currency display formatted for the selected language.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript using ES modules
- Chart.js 4.6.3 loaded from a version-pinned CDN

The project runs directly in a browser and does not require a frontend framework, compilation, bundling, or a production build.

## Project structure

```text
.
|-- css/
|   `-- style.css
|-- js/
|   |-- app.js
|   |-- calculator.js
|   |-- chart.js
|   |-- translations.js
|   `-- validation.js
|-- tests/
|   `-- calculator.test.mjs
|-- index.html
|-- .gitignore
`-- README.md
```

## Run locally

From the project directory, start a local static server:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000> in your browser. Serving the files locally allows the browser to load the JavaScript ES module.

## Run unit tests

Run the calculator unit tests with Node.js's built-in test runner:

```bash
node --test
```

## GitHub repository

<https://github.com/VassilStoyanov/Exam-Programming-Fundamentals-with-AI>
