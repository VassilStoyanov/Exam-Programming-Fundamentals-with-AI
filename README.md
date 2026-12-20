# LeadPredictor

LeadPredictor is a static, interactive lead generation calculator. It calculates the customers, leads, and prospects required to achieve a revenue target and updates the forecast as campaign inputs change.

The monthly Chart.js visualization illustrates cumulative progress uniformly across the selected campaign months. It is an illustrative forecast, not a statistically validated prediction model. The interface supports English and Bulgarian, and USD, EUR, and BGN display formatting. Currency selection changes formatting only; it does not convert values or apply exchange rates.

## Features

- Live funnel calculations as revenue, order value, or response rates change.
- Campaign date validation and a responsive monthly forecast chart.
- English and Bulgarian interface translations.
- Locale-aware number, date, and currency formatting.
- Responsive layouts and accessible form controls.
- No backend, frontend framework, compilation, bundling, or build step.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript using ES modules
- Chart.js 4.6.3 loaded from a version-pinned CDN
- Node.js built-in test runner (`node:test`) for calculator tests

## Calculator formulas

The calculator rounds each funnel stage up to the next whole person before calculating the next stage:

```text
Customers = ceil(Revenue / Average Order Value)
Leads = ceil(Customers * 100 / Lead Response Rate)
Prospects = ceil(Leads * 100 / Prospect Response Rate)
```

For the monthly chart, each campaign month receives a cumulative fraction (`month index / total months`). The cumulative count for each stage is the ceiling of its overall total multiplied by that fraction. The last month matches the overall totals.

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
|-- netlify.toml
`-- README.md
```

## Run locally

From the project directory, start a local static server:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000> in your browser. Serving the files locally allows the browser to load the JavaScript ES module.

## Run tests

Run the calculator unit tests with Node.js's built-in test runner (no extra test packages are required):

```bash
node --test
```

## GitHub repository

<https://github.com/VassilStoyanov/Exam-Programming-Fundamentals-with-AI>

## Netlify deployment

The repository is configured for a static Netlify deployment. To connect it:

1. Sign in to Netlify and choose **Add new site** > **Import an existing project**.
2. Select **GitHub**, authorize Netlify if prompted, and choose this repository.
3. Set the production branch to `main`.
4. Leave the build command empty and set the publish directory to `.` (the repository root).
5. Deploy the site. Netlify will provide the actual public URL after publishing.

These settings are also recorded in `netlify.toml`. No build command or backend is needed. After the first successful deployment, add the URL below.

## Live demo

Not published yet. Add the Netlify URL here after the site has been successfully deployed and verified.
