function parseNumericInput(value) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    return Number(value);
  }

  return Number.NaN;
}

export function validateInputs(inputs) {
  const source = inputs && typeof inputs === "object" ? inputs : {};
  const values = {
    revenue: parseNumericInput(source.revenue),
    averageOrderValue: parseNumericInput(source.averageOrderValue),
    leadResponseRate: parseNumericInput(source.leadResponseRate),
    prospectResponseRate: parseNumericInput(source.prospectResponseRate)
  };
  const errors = {};

  if (!Number.isFinite(values.revenue)) {
    errors.revenue = "Enter a finite revenue amount.";
  } else if (values.revenue < 0) {
    errors.revenue = "Revenue must be zero or greater.";
  }

  if (!Number.isFinite(values.averageOrderValue)) {
    errors.averageOrderValue = "Enter a finite average order value.";
  } else if (values.averageOrderValue <= 0) {
    errors.averageOrderValue = "Average order value must be greater than zero.";
  }

  if (!Number.isFinite(values.leadResponseRate)) {
    errors.leadResponseRate = "Enter a valid lead response rate.";
  } else if (values.leadResponseRate <= 0) {
    errors.leadResponseRate = "Lead response rate must be greater than zero.";
  } else if (
    Number.isFinite(values.revenue) &&
    values.revenue > 0 &&
    values.leadResponseRate > 100
  ) {
    errors.leadResponseRate =
      "Lead response rate cannot exceed 100% when customers are required.";
  }

  const leadsAreRequired =
    Number.isFinite(values.revenue) &&
    values.revenue > 0 &&
    Number.isFinite(values.leadResponseRate) &&
    values.leadResponseRate > 0;

  if (!Number.isFinite(values.prospectResponseRate)) {
    errors.prospectResponseRate = "Enter a valid prospect response rate.";
  } else if (values.prospectResponseRate <= 0) {
    errors.prospectResponseRate =
      "Prospect response rate must be greater than zero.";
  } else if (leadsAreRequired && values.prospectResponseRate > 100) {
    errors.prospectResponseRate =
      "Prospect response rate cannot exceed 100% when leads are required.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    values
  };
}
