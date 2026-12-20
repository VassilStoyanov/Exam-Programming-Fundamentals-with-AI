import { calculateFunnel } from "./calculator.js";
import {
  calculateMonthlyForecast,
  createCampaignChart,
  updateCampaignChart,
  validateCampaignDates
} from "./chart.js";
import { validateInputs } from "./validation.js";

const revenueInput = document.getElementById("total-revenue");
const averageOrderValueInput = document.getElementById("average-order-value");
const leadResponseRateInput = document.getElementById("lead-response-rate");
const prospectResponseRateInput = document.getElementById("prospect-response-rate");
const campaignStartInput = document.getElementById("campaign-start");
const campaignEndInput = document.getElementById("campaign-end");
const currencyInput = document.getElementById("currency");
const settingsForm = document.querySelector(".settings-form");
const calculatorError = document.getElementById("calculator-error");
const chartCanvas = document.getElementById("campaign-chart");
const chartContainer = document.getElementById("chart-container");
const chartFallback = document.getElementById("chart-fallback");
const chartStatus = document.getElementById("chart-status");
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
const campaignChart = createCampaignChart(chartCanvas);

if (!campaignChart) {
  chartContainer.hidden = true;
  chartFallback.hidden = false;
  chartFallback.textContent =
    "The monthly chart could not load because Chart.js is unavailable. Check your internet connection and reload the page; the calculator remains available.";
}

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

const dateValidationElements = {
  startDate: {
    input: campaignStartInput,
    message: document.getElementById("campaign-start-error")
  },
  endDate: {
    input: campaignEndInput,
    message: document.getElementById("campaign-end-error")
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

function updateValidationMessages(elements, errors) {
  Object.entries(elements).forEach(([name, field]) => {
    const message = errors[name] || "";
    field.input.setAttribute("aria-invalid", String(Boolean(message)));
    field.message.textContent = message;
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
}

function clearMonthlyForecast(message) {
  updateCampaignChart(campaignChart, []);
  chartStatus.textContent = message;
  chartCanvas.setAttribute("aria-label", message);
}

function updateMonthlyForecast(funnel, dateValidation) {
  if (!dateValidation.isValid) {
    clearMonthlyForecast(
      "Choose valid campaign start and end dates to view monthly projections."
    );
    return;
  }

  const forecast = calculateMonthlyForecast(
    campaignStartInput.value,
    campaignEndInput.value,
    funnel
  );

  updateCampaignChart(campaignChart, forecast);
  chartStatus.textContent = campaignChart
    ? ""
    : "Monthly projections are calculated, but the chart library is unavailable.";
  chartCanvas.setAttribute(
    "aria-label",
    `Monthly cumulative projections from ${forecast[0].label} to ${
      forecast[forecast.length - 1].label
    }. Final totals: ${numberFormatter.format(funnel.customers)} customers, ${numberFormatter.format(funnel.leads)} leads, and ${numberFormatter.format(funnel.prospects)} prospects.`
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
  const dateValidation = validateCampaignDates(
    campaignStartInput.value,
    campaignEndInput.value
  );

  updateValidationMessages(validationElements, validation.errors);
  updateValidationMessages(dateValidationElements, dateValidation.errors);
  calculatorError.hidden = true;
  calculatorError.textContent = "";

  if (!validation.isValid) {
    clearDashboard();
    clearMonthlyForecast(
      "Enter valid revenue and response values to view monthly projections."
    );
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
    clearMonthlyForecast(
      "Monthly projections are unavailable until the calculator values are within range."
    );
    return;
  }

  updateStatistics(funnel);
  updateMonthlyForecast(funnel, dateValidation);
}

[
  revenueInput,
  averageOrderValueInput,
  campaignStartInput,
  campaignEndInput,
  ...responseSliderBindings.map(({ input }) => input)
].forEach((input) => input.addEventListener("input", updateCalculator));

currencyInput.addEventListener("change", updateCurrencyPreviews);
settingsForm.addEventListener("submit", (event) => event.preventDefault());

updateCalculator();
