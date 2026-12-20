function assertFiniteNumber(value, name) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
}

function assertRequiredCount(value, name) {
  if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(value)) {
    throw new RangeError(`${name} exceeds the supported whole-number range.`);
  }

  return value;
}

function assertResponseRate(rate, peopleRequired, name) {
  assertFiniteNumber(rate, name);

  if (rate <= 0) {
    throw new RangeError(`${name} must be greater than zero.`);
  }

  if (peopleRequired > 0 && rate > 100) {
    throw new RangeError(`${name} cannot be greater than 100% when people are required.`);
  }
}

export function calculateCustomers(revenue, averageOrderValue) {
  assertFiniteNumber(revenue, "Revenue");
  assertFiniteNumber(averageOrderValue, "Average order value");

  if (revenue < 0) {
    throw new RangeError("Revenue must be zero or greater.");
  }

  if (averageOrderValue <= 0) {
    throw new RangeError("Average order value must be greater than zero.");
  }

  // Customers are the revenue target divided by the average value of one order.
  return assertRequiredCount(
    Math.ceil(revenue / averageOrderValue),
    "Customer count"
  );
}

export function calculateLeads(customers, leadResponseRate) {
  assertFiniteNumber(customers, "Customers");

  if (customers < 0) {
    throw new RangeError("Customers must be zero or greater.");
  }

  assertResponseRate(leadResponseRate, customers, "Lead response rate");

  // Leads are the required customers scaled by the lead response rate.
  return assertRequiredCount(
    Math.ceil((customers * 100) / leadResponseRate),
    "Lead count"
  );
}

export function calculateProspects(leads, prospectResponseRate) {
  assertFiniteNumber(leads, "Leads");

  if (leads < 0) {
    throw new RangeError("Leads must be zero or greater.");
  }

  assertResponseRate(prospectResponseRate, leads, "Prospect response rate");

  // Prospects are the required leads scaled by the prospect response rate.
  return assertRequiredCount(
    Math.ceil((leads * 100) / prospectResponseRate),
    "Prospect count"
  );
}

export function calculateFunnel({
  revenue,
  averageOrderValue,
  leadResponseRate,
  prospectResponseRate
}) {
  const customers = calculateCustomers(revenue, averageOrderValue);
  const leads = calculateLeads(customers, leadResponseRate);
  const prospects = calculateProspects(leads, prospectResponseRate);

  return { customers, leads, prospects };
}

export function calculateFunnelPercentages({ customers, leads, prospects }) {
  return {
    prospects: 100,
    leads: prospects > 0 ? (leads / prospects) * 100 : 0,
    customers: prospects > 0 ? (customers / prospects) * 100 : 0
  };
}
