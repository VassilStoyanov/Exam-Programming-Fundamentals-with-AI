import { calculateFunnel } from "./calculator.js";
import { validateInputs } from "./validation.js";

const revenueInput = document.getElementById("total-revenue");
const averageOrderValueInput = document.getElementById("average-order-value");
const leadResponseRateInput = document.getElementById("lead-response-rate");
const prospectResponseRateInput = document.getElementById("prospect-response-rate");
const currencyInput = document.getElementById("currency");
const settingsForm = document.querySelector(".settings-form");
const calculatorError = document.getElementById("calculator-error");
const forecastChart = document.querySelector(".forecast-chart");
const totalRevenuePreview = document.getElementById("total-revenue-preview");
const averageOrderValuePreview = document.getElementById(
  "average-order-value-preview"
);
const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0
});
const percentageFormatter = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1
});
const currencyFormatters = new Map(
  ["USD", "EUR", "BGN"].map((currency) => [
    currency,
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency
    })
  ])
);

const validationElements = {
  revenue: {
    input: revenueInput,
    message: document.getElementById("total-revenue-error")
  },
  averageOrderValue: {
    input: averageOrderValueInput,
    message: document.getElementById("average-order-value-error")
  },
  leadResponseRate: {
    input: leadResponseRateInput,
    message: document.getElementById("lead-response-error")
  },
  prospectResponseRate: {
    input: prospectResponseRateInput,
    message: document.getElementById("prospect-response-error")
  }
};

const responseSliderBindings = [
  {
    input: leadResponseRateInput,
    output: document.getElementById("lead-response-value")
  },
  {
    input: prospectResponseRateInput,
    output: document.getElementById("prospect-response-value")
  }
];

const statisticElements = {
  prospects: {
    value: document.querySelector('[data-stat-value="prospects"]'),
    percentage: document.querySelector('[data-stat-percentage="prospects"]'),
    progress: document.querySelector('[data-stat-progress="prospects"]')
  },
  leads: {
    value: document.querySelector('[data-stat-value="leads"]'),
    percentage: document.querySelector('[data-stat-percentage="leads"]'),
    progress: document.querySelector('[data-stat-progress="leads"]')
  },
  customers: {
    value: document.querySelector('[data-stat-value="customers"]'),
    percentage: document.querySelector('[data-stat-percentage="customers"]'),
    progress: document.querySelector('[data-stat-progress="customers"]')
  }
};

const chartScaleElements = {
  start: document.querySelector('[data-chart-scale="start"]'),
  first: document.querySelector('[data-chart-scale="first"]'),
  second: document.querySelector('[data-chart-scale="second"]'),
  end: document.querySelector('[data-chart-scale="end"]')
};

function updateCurrencyPreviews() {
  const formatter = currencyFormatters.get(currencyInput.value);
  const revenue = revenueInput.valueAsNumber;
  const averageOrderValue = averageOrderValueInput.valueAsNumber;

  const formattedRevenue =
    formatter && Number.isFinite(revenue) && revenue >= 0
      ? formatter.format(revenue)
      : "—";
  const formattedOrderValue =
    formatter && Number.isFinite(averageOrderValue) && averageOrderValue > 0
      ? formatter.format(averageOrderValue)
      : "—";

  totalRevenuePreview.value = formattedRevenue;
  totalRevenuePreview.textContent = formattedRevenue;
  averageOrderValuePreview.value = formattedOrderValue;
  averageOrderValuePreview.textContent = formattedOrderValue;
}

function updateResponseSliderDisplays() {
  responseSliderBindings.forEach(({ input, output }) => {
    const min = Number(input.min);
    const max = Number(input.max);
    const value = Number(input.value);
    const progress = max > min ? ((value - min) / (max - min)) * 100 : 0;

    output.value = `${value}%`;
    output.textContent = `${value}%`;
    input.style.setProperty("--range-progress", `${progress}%`);
  });
}

function updateValidationMessages(errors) {
  Object.entries(validationElements).forEach(([name, elements]) => {
    const message = errors[name] || "";
    elements.input.setAttribute("aria-invalid", String(Boolean(message)));
    elements.message.textContent = message;
  });
}

function updateProgressBar(progressElement, percentage) {
  const safePercentage = Math.min(100, Math.max(0, percentage));
  const formattedPercentage = percentageFormatter.format(safePercentage / 100);
  const fill = progressElement.querySelector(".stat-progress-fill");

  fill.style.setProperty("--progress-value", `${safePercentage}%`);
  progressElement.setAttribute("aria-valuenow", String(safePercentage));
  progressElement.setAttribute("aria-valuetext", formattedPercentage);
}

function updateStatistics(funnel) {
  const percentages = {
    prospects: 100,
    leads: funnel.prospects > 0 ? (funnel.leads / funnel.prospects) * 100 : 0,
    customers:
      funnel.prospects > 0 ? (funnel.customers / funnel.prospects) * 100 : 0
  };

  Object.entries(funnel).forEach(([name, count]) => {
    const elements = statisticElements[name];
    const percentage = percentages[name];
    const formattedPercentage = percentageFormatter.format(percentage / 100);

    elements.value.textContent = numberFormatter.format(count);
    elements.percentage.textContent = formattedPercentage;
    updateProgressBar(elements.progress, percentage);
  });
}

function updateForecastChart(funnel) {
  const chartShares = {
    prospects: funnel.prospects > 0 ? 100 : 0,
    leads: funnel.prospects > 0 ? (funnel.leads / funnel.prospects) * 100 : 0,
    customers:
      funnel.prospects > 0 ? (funnel.customers / funnel.prospects) * 100 : 0
  };

  Object.entries(funnel).forEach(([name, count]) => {
    document.querySelector(`[data-chart-value="${name}"]`).textContent =
      numberFormatter.format(count);
    document
      .querySelector(`[data-chart-bar="${name}"]`)
      .style.setProperty("--bar-width", `${chartShares[name]}%`);
  });

  chartScaleElements.start.textContent = "0";
  chartScaleElements.first.textContent = numberFormatter.format(
    Math.round(funnel.prospects * 0.32)
  );
  chartScaleElements.second.textContent = numberFormatter.format(
    Math.round(funnel.prospects * 0.64)
  );
  chartScaleElements.end.textContent = numberFormatter.format(funnel.prospects);
  forecastChart.setAttribute(
    "aria-label",
    `Campaign funnel forecast: ${numberFormatter.format(funnel.prospects)} prospects, ${numberFormatter.format(funnel.leads)} leads, and ${numberFormatter.format(funnel.customers)} customers.`
  );
}

function clearDashboard() {
  Object.values(statisticElements).forEach((elements) => {
    elements.value.textContent = "—";
    elements.percentage.textContent = "—";
    elements.progress.setAttribute("aria-valuenow", "0");
    elements.progress.setAttribute("aria-valuetext", "Unavailable");
    elements.progress
      .querySelector(".stat-progress-fill")
      .style.setProperty("--progress-value", "0%");
  });

  ["prospects", "leads", "customers"].forEach((name) => {
    document.querySelector(`[data-chart-value="${name}"]`).textContent = "—";
    document
      .querySelector(`[data-chart-bar="${name}"]`)
      .style.setProperty("--bar-width", "0%");
  });

  Object.values(chartScaleElements).forEach((element) => {
    element.textContent = "—";
  });
  forecastChart.setAttribute(
    "aria-label",
    "Campaign forecast unavailable because one or more inputs need attention."
  );
}

function updateCalculator() {
  updateResponseSliderDisplays();
  updateCurrencyPreviews();

  const validation = validateInputs({
    revenue: revenueInput.value,
    averageOrderValue: averageOrderValueInput.value,
    leadResponseRate: leadResponseRateInput.value,
    prospectResponseRate: prospectResponseRateInput.value
  });

  updateValidationMessages(validation.errors);
  calculatorError.hidden = true;
  calculatorError.textContent = "";

  if (!validation.isValid) {
    clearDashboard();
    return;
  }

  let funnel;

  try {
    funnel = calculateFunnel(validation.values);
  } catch (error) {
    if (!(error instanceof RangeError)) {
      throw error;
    }

    calculatorError.textContent =
      "The required funnel is too large to represent safely. Reduce the revenue target or adjust the response rates.";
    calculatorError.hidden = false;
    clearDashboard();
    return;
  }

  updateStatistics(funnel);
  updateForecastChart(funnel);
}

[revenueInput, averageOrderValueInput, ...responseSliderBindings.map(({ input }) => input)]
  .forEach((input) => input.addEventListener("input", updateCalculator));

currencyInput.addEventListener("change", updateCurrencyPreviews);
settingsForm.addEventListener("submit", (event) => event.preventDefault());

updateCalculator();
