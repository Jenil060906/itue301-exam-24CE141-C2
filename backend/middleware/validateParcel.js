const { SERVICE_TYPES } = require('../models/Parcel');

// Validates the POST /parcels body and returns 400 BEFORE any database call.
// (Range checks such as weight 0.1–30 kg are enforced by the Mongoose schema.)
function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (!originHubId || typeof originHubId !== 'string') {
    errors.push('originHubId is required');
  }
  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    errors.push('destinationCity must be a non-empty string');
  }
  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    errors.push('weightKg must be a number');
  }
  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) {
    errors.push(`serviceType must be one of: ${SERVICE_TYPES.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: 'Invalid parcel data', errors });
  }

  next();
}

module.exports = validateParcel;
