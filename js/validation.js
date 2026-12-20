import { translate } from "./translations.js";

function parseNumericInput(value) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    return Number(value);
  }

  return Number.NaN;
}

export function validateInputs(inputs, language = "en") {
  const source = inputs && typeof inputs === "object" ? inputs : {};
  const values = {
    revenue: parseNumericInput(source.revenue),
    averageOrderValue: parseNumericInput(source.averageOrderValue),
    leadResponseRate: parseNumericInput(source.leadResponseRate),
    prospectResponseRate: parseNumericInput(source.prospectResponseRate)
  };
  const errors = {};

  if (!Number.isFinite(values.revenue)) {
    errors.revenue = translate(language, "revenueFinite");
  } else if (values.revenue < 0) {
    errors.revenue = translate(language, "revenueNonnegative");
  }

  if (!Number.isFinite(values.averageOrderValue)) {
    errors.averageOrderValue = translate(language, "averageOrderFinite");
  } else if (values.averageOrderValue <= 0) {
    errors.averageOrderValue = translate(language, "averageOrderPositive");
  }

  if (!Number.isFinite(values.leadResponseRate)) {
    errors.leadResponseRate = translate(language, "leadRateFinite");
  } else if (values.leadResponseRate <= 0) {
    errors.leadResponseRate = translate(language, "leadRatePositive");
  } else if (
    Number.isFinite(values.revenue) &&
    values.revenue > 0 &&
    values.leadResponseRate > 100
  ) {
    errors.leadResponseRate = translate(language, "leadRateMaximum");
  }

  const leadsAreRequired =
    Number.isFinite(values.revenue) &&
    values.revenue > 0 &&
    Number.isFinite(values.leadResponseRate) &&
    values.leadResponseRate > 0;

  if (!Number.isFinite(values.prospectResponseRate)) {
    errors.prospectResponseRate = translate(language, "prospectRateFinite");
  } else if (values.prospectResponseRate <= 0) {
    errors.prospectResponseRate = translate(language, "prospectRatePositive");
  } else if (leadsAreRequired && values.prospectResponseRate > 100) {
    errors.prospectResponseRate = translate(language, "prospectRateMaximum");
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    values
  };
}
