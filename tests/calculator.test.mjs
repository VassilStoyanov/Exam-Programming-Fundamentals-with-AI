import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateFunnel,
  calculateFunnelPercentages
} from "../js/calculator.js";
import {
  calculateMonthlyForecast,
  validateCampaignDates
} from "../js/chart.js";
import { validateInputs } from "../js/validation.js";

function validInputs(overrides = {}) {
  return {
    revenue: 10000,
    averageOrderValue: 1000,
    leadResponseRate: 40,
    prospectResponseRate: 20,
    ...overrides
  };
}

test("default values calculate the expected funnel", () => {
  const validation = validateInputs(validInputs());

  assert.equal(validation.isValid, true);
  assert.deepEqual(calculateFunnel(validation.values), {
    customers: 10,
    leads: 25,
    prospects: 125
  });
});

test("different values calculate the expected funnel", () => {
  assert.deepEqual(
    calculateFunnel(
      validInputs({
        revenue: 20000,
        averageOrderValue: 500,
        leadResponseRate: 50,
        prospectResponseRate: 25
      })
    ),
    { customers: 40, leads: 80, prospects: 320 }
  );
});

test("zero revenue safely produces zero required people", () => {
  const inputs = validInputs({ revenue: 0 });
  const validation = validateInputs(inputs);
  const funnel = calculateFunnel(validation.values);

  assert.equal(validation.isValid, true);
  assert.deepEqual(funnel, {
    customers: 0,
    leads: 0,
    prospects: 0
  });
  assert.deepEqual(calculateFunnelPercentages(funnel), {
    prospects: 100,
    leads: 0,
    customers: 0
  });
});

test("zero average order value is rejected", () => {
  const validation = validateInputs(validInputs({ averageOrderValue: 0 }));

  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.averageOrderValue);
  assert.throws(
    () => calculateFunnel(validInputs({ averageOrderValue: 0 })),
    RangeError
  );
});

test("zero lead response rate is rejected when customers are required", () => {
  const validation = validateInputs(validInputs({ leadResponseRate: 0 }));

  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.leadResponseRate);
});

test("zero prospect response rate is rejected when leads are required", () => {
  const validation = validateInputs(validInputs({ prospectResponseRate: 0 }));

  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.prospectResponseRate);
});

test("negative revenue is rejected", () => {
  const validation = validateInputs(validInputs({ revenue: -1 }));

  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.revenue);
});

test("negative average order value is rejected", () => {
  const validation = validateInputs(validInputs({ averageOrderValue: -1 }));

  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.averageOrderValue);
});

test("response rates below zero or above 100 are rejected", () => {
  const invalidCases = [
    ["leadResponseRate", -1],
    ["leadResponseRate", 101],
    ["prospectResponseRate", -1],
    ["prospectResponseRate", 101]
  ];

  invalidCases.forEach(([field, value]) => {
    const validation = validateInputs(validInputs({ [field]: value }));

    assert.equal(validation.isValid, false, `${field}=${value}`);
    assert.ok(validation.errors[field], `${field}=${value}`);
  });
});

test("fractional people are rounded up sequentially", () => {
  assert.deepEqual(
    calculateFunnel(
      validInputs({
        revenue: 1050,
        averageOrderValue: 1000,
        leadResponseRate: 50,
        prospectResponseRate: 20
      })
    ),
    { customers: 2, leads: 4, prospects: 20 }
  );
});

test("campaign end dates before start dates are rejected", () => {
  const validation = validateCampaignDates("2026-11-30", "2026-05-01");

  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.endDate);
});

test("monthly forecast is cumulative and ends at the exact totals", () => {
  const totals = calculateFunnel(validInputs());
  const forecast = calculateMonthlyForecast(
    "2026-05-01",
    "2026-11-30",
    totals
  );

  assert.equal(forecast.length, 7);

  for (const stage of ["customers", "leads", "prospects"]) {
    let previousValue = 0;

    for (const month of forecast) {
      assert.ok(Number.isInteger(month[stage]));
      assert.ok(month[stage] >= previousValue);
      previousValue = month[stage];
    }

    assert.equal(forecast.at(-1)[stage], totals[stage]);
  }
});

test("funnel percentages match the expected shares", () => {
  assert.deepEqual(
    calculateFunnelPercentages({
      prospects: 125,
      leads: 25,
      customers: 10
    }),
    { prospects: 100, leads: 20, customers: 8 }
  );
});
