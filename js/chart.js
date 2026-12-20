const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

const DATASET_STYLES = [
  { label: "Customers", color: "#38BDF8", key: "customers" },
  { label: "Leads", color: "#818CF8", key: "leads" },
  { label: "Prospects", color: "#64748B", key: "prospects" }
];

const countFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0
});

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function parseCalendarDate(value) {
  if (typeof value !== "string") {
    return null;
  }

  const match = value.match(/^(\d{4,})-(\d{2})-(\d{2})$/);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!Number.isSafeInteger(year) || year < 1 || month < 1 || month > 12) {
    return null;
  }

  const daysPerMonth = [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31
  ];

  if (day < 1 || day > daysPerMonth[month - 1]) {
    return null;
  }

  return {
    year,
    month,
    day,
    monthIndex: year * 12 + month - 1
  };
}

function isBefore(left, right) {
  return (
    left.year < right.year ||
    (left.year === right.year && left.month < right.month) ||
    (left.year === right.year &&
      left.month === right.month &&
      left.day < right.day)
  );
}

export function validateCampaignDates(startDateValue, endDateValue) {
  const start = parseCalendarDate(startDateValue);
  const end = parseCalendarDate(endDateValue);
  const errors = {};

  if (!start) {
    errors.startDate = "Enter a valid campaign start date.";
  }

  if (!end) {
    errors.endDate = "Enter a valid campaign end date.";
  }

  if (start && end && isBefore(end, start)) {
    errors.endDate = "Campaign end date cannot be earlier than the start date.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    start,
    end
  };
}

export function calculateMonthlyForecast(startDateValue, endDateValue, totals) {
  const dates = validateCampaignDates(startDateValue, endDateValue);

  if (!dates.isValid) {
    throw new RangeError(
      dates.errors.startDate || dates.errors.endDate
    );
  }

  for (const key of ["customers", "leads", "prospects"]) {
    if (!Number.isSafeInteger(totals[key]) || totals[key] < 0) {
      throw new RangeError(`${key} total must be a non-negative whole number.`);
    }
  }

  const totalMonths = dates.end.monthIndex - dates.start.monthIndex + 1;
  const forecast = [];

  // Spread each final funnel total uniformly across every calendar month touched.
  for (let monthIndex = 1; monthIndex <= totalMonths; monthIndex += 1) {
    const cumulativeFraction = monthIndex / totalMonths;
    const absoluteMonth = dates.start.monthIndex + monthIndex - 1;
    const year = Math.floor(absoluteMonth / 12);
    const month = absoluteMonth % 12;

    forecast.push({
      label: `${MONTH_NAMES[month]} ${year}`,
      customers: Math.min(
        totals.customers,
        Math.ceil(totals.customers * cumulativeFraction)
      ),
      leads: Math.min(
        totals.leads,
        Math.ceil(totals.leads * cumulativeFraction)
      ),
      prospects: Math.min(
        totals.prospects,
        Math.ceil(totals.prospects * cumulativeFraction)
      )
    });
  }

  return forecast;
}

export function createCampaignChart(canvas) {
  const ChartConstructor = globalThis.Chart;

  if (typeof ChartConstructor !== "function") {
    return null;
  }

  return new ChartConstructor(canvas, {
    type: "bar",
    data: {
      labels: [],
      datasets: DATASET_STYLES.map(({ label, color }) => ({
        label,
        data: [],
        backgroundColor: color,
        borderColor: color,
        borderWidth: 1,
        borderRadius: 6,
        borderSkipped: false,
        barPercentage: 0.78,
        categoryPercentage: 0.76,
        grouped: true
      }))
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      normalized: true,
      animation: {
        duration: 450,
        easing: "easeOutQuart"
      },
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: {
            color: "#CBD5E1",
            usePointStyle: true,
            pointStyle: "circle",
            pointStyleWidth: 8,
            boxWidth: 8,
            boxHeight: 8,
            padding: 18
          }
        },
        tooltip: {
          mode: "index",
          intersect: false,
          backgroundColor: "#0B1220",
          titleColor: "#F8FAFC",
          bodyColor: "#CBD5E1",
          borderColor: "rgba(148, 163, 184, 0.24)",
          borderWidth: 1,
          padding: 12,
          cornerRadius: 10,
          displayColors: true,
          callbacks: {
            title(items) {
              return items.length ? `Month: ${items[0].label}` : "";
            },
            label(context) {
              return `${context.dataset.label}: ${countFormatter.format(
                context.parsed.x
              )}`;
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          stacked: false,
          ticks: {
            color: "#94A3B8",
            precision: 0,
            maxTicksLimit: 6
          },
          grid: {
            color: "rgba(148, 163, 184, 0.12)",
            drawBorder: false
          }
        },
        y: {
          stacked: false,
          ticks: {
            color: "#CBD5E1"
          },
          grid: {
            display: false,
            drawBorder: false
          }
        }
      }
    }
  });
}

export function updateCampaignChart(chart, forecast) {
  if (!chart) {
    return;
  }

  chart.data.labels = forecast.map((month) => month.label);
  chart.data.datasets = DATASET_STYLES.map(({ label, color, key }) => ({
    label,
    data: forecast.map((month) => month[key]),
    backgroundColor: color,
    borderColor: color,
    borderWidth: 1,
    borderRadius: 6,
    borderSkipped: false,
    barPercentage: 0.78,
    categoryPercentage: 0.76,
    grouped: true
  }));
  chart.update();
}
