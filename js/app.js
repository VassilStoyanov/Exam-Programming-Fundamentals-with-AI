import { calculateFunnel } from "./calculator.js";
import {
  calculateMonthlyForecast,
  createCampaignChart,
  updateCampaignChart,
  validateCampaignDates
} from "./chart.js";
import { getLocale, translate, translations } from "./translations.js";
import { validateInputs } from "./validation.js";

const revenueInput = document.getElementById("total-revenue");
const averageOrderValueInput = document.getElementById("average-order-value");
const leadResponseRateInput = document.getElementById("lead-response-rate");
const prospectResponseRateInput = document.getElementById("prospect-response-rate");
const campaignStartInput = document.getElementById("campaign-start");
const campaignEndInput = document.getElementById("campaign-end");
const languageInput = document.getElementById("language");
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
let language = translations[languageInput.value] ? languageInput.value : "en";
let numberFormatter = new Intl.NumberFormat(getLocale(language), {
  maximumFractionDigits: 0
});
let percentageFormatter = new Intl.NumberFormat(getLocale(language), {
  style: "percent",
  maximumFractionDigits: 1
});

function createCurrencyFormatters(locale) {
  return new Map(
    ["USD", "EUR", "BGN"].map((currency) => [
      currency,
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency
      })
    ])
  );
}

let currencyFormatters = createCurrencyFormatters(getLocale(language));
const campaignChart = createCampaignChart(chartCanvas, language);

if (!campaignChart) {
  chartContainer.hidden = true;
  chartFallback.hidden = false;
  chartFallback.textContent = translate(language, "chartCdnUnavailable");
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
    const formattedValue = percentageFormatter.format(value / 100);

    output.value = formattedValue;
    output.textContent = formattedValue;
    input.setAttribute("aria-valuetext", formattedValue);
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
    elements.progress.setAttribute(
      "aria-label",
      translate(language, `progress${name[0].toUpperCase()}${name.slice(1)}`)
    );
    updateProgressBar(elements.progress, percentage);
  });
}

function clearDashboard() {
  Object.entries(statisticElements).forEach(([name, elements]) => {
    elements.value.textContent = "—";
    elements.percentage.textContent = "—";
    elements.progress.setAttribute(
      "aria-label",
      translate(language, `progress${name[0].toUpperCase()}${name.slice(1)}`)
    );
    elements.progress.setAttribute("aria-valuenow", "0");
    elements.progress.setAttribute(
      "aria-valuetext",
      translate(language, "unavailable")
    );
    elements.progress
      .querySelector(".stat-progress-fill")
      .style.setProperty("--progress-value", "0%");
  });
}

function clearMonthlyForecast(message) {
  updateCampaignChart(campaignChart, [], language);
  chartStatus.textContent = message;
  chartCanvas.setAttribute("aria-label", message);
}

function updateMonthlyForecast(funnel, dateValidation) {
  if (!dateValidation.isValid) {
    clearMonthlyForecast(translate(language, "chartInvalidDates"));
    return;
  }

  const forecast = calculateMonthlyForecast(
    campaignStartInput.value,
    campaignEndInput.value,
    funnel,
    language
  );

  updateCampaignChart(campaignChart, forecast, language);
  chartStatus.textContent = campaignChart
    ? ""
    : translate(language, "chartUnavailable");
  chartCanvas.setAttribute(
    "aria-label",
    translate(language, "chartForecastAccessible", {
      start: forecast[0].label,
      end: forecast[forecast.length - 1].label,
      customers: numberFormatter.format(funnel.customers),
      leads: numberFormatter.format(funnel.leads),
      prospects: numberFormatter.format(funnel.prospects)
    })
  );
}

function updateCalculator() {
  updateResponseSliderDisplays();
  updateCurrencyPreviews();

  const validation = validateInputs(
    {
      revenue: revenueInput.value,
      averageOrderValue: averageOrderValueInput.value,
      leadResponseRate: leadResponseRateInput.value,
      prospectResponseRate: prospectResponseRateInput.value
    },
    language
  );
  const dateValidation = validateCampaignDates(
    campaignStartInput.value,
    campaignEndInput.value,
    language
  );

  updateValidationMessages(validationElements, validation.errors);
  updateValidationMessages(dateValidationElements, dateValidation.errors);
  calculatorError.hidden = true;
  calculatorError.textContent = "";

  if (!validation.isValid) {
    clearDashboard();
    clearMonthlyForecast(translate(language, "chartInvalidInputs"));
    return;
  }

  let funnel;

  try {
    funnel = calculateFunnel(validation.values);
  } catch (error) {
    if (!(error instanceof RangeError)) {
      throw error;
    }

    calculatorError.textContent = translate(language, "calculatorTooLarge");
    calculatorError.hidden = false;
    clearDashboard();
    clearMonthlyForecast(translate(language, "chartRangeUnavailable"));
    return;
  }

  updateStatistics(funnel);
  updateMonthlyForecast(funnel, dateValidation);
}

export function setLanguage(nextLanguage) {
  language = Object.prototype.hasOwnProperty.call(translations, nextLanguage)
    ? nextLanguage
    : "en";

  document.documentElement.lang = language;
  document.title = translate(language, "documentTitle");
  document.querySelector('meta[name="description"]').content = translate(
    language,
    "metaDescription"
  );
  languageInput.value = language;
  numberFormatter = new Intl.NumberFormat(getLocale(language), {
    maximumFractionDigits: 0
  });
  percentageFormatter = new Intl.NumberFormat(getLocale(language), {
    style: "percent",
    maximumFractionDigits: 1
  });
  currencyFormatters = createCurrencyFormatters(getLocale(language));

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = translate(language, element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute(
      "aria-label",
      translate(language, element.dataset.i18nAriaLabel)
    );
  });
  document.querySelectorAll("[data-i18n-content]").forEach((element) => {
    element.content = translate(language, element.dataset.i18nContent);
  });

  chartCanvas.textContent = translate(language, "chartCanvasFallback");
  if (!campaignChart && !chartFallback.hidden) {
    chartFallback.textContent = translate(language, "chartCdnUnavailable");
  }
  document.querySelectorAll("[data-range-scale]").forEach((element) => {
    const value = element.dataset.rangeScale === "min" ? 0 : 100;
    element.textContent = percentageFormatter.format(value / 100);
  });
  updateCalculator();
}

[
  revenueInput,
  averageOrderValueInput,
  campaignStartInput,
  campaignEndInput,
  ...responseSliderBindings.map(({ input }) => input)
].forEach((input) => input.addEventListener("input", updateCalculator));

languageInput.addEventListener("change", () => setLanguage(languageInput.value));
currencyInput.addEventListener("change", updateCurrencyPreviews);
settingsForm.addEventListener("submit", (event) => event.preventDefault());

setLanguage(language);
