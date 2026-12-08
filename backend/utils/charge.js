// Scenario rule: charge = ₹50 + ₹20 × weightKg, × 1.5 for express, rounded to the nearest rupee.
// Example: 2 kg express = (50 + 40) × 1.5 = ₹135
const BASE_CHARGE = 50;
const PER_KG = 20;
const EXPRESS_MULTIPLIER = 1.5;

function calculateCharge(weightKg, serviceType) {
  const base = BASE_CHARGE + PER_KG * weightKg;
  const total = serviceType === 'express' ? base * EXPRESS_MULTIPLIER : base;
  return Math.round(total);
}

module.exports = { calculateCharge };
