const mongoose = require('mongoose');

// Forward-only delivery flow (cancelled is outside the flow)
const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
const PARCEL_STATUSES = [...STATUS_FLOW, 'cancelled'];
const SERVICE_TYPES = ['standard', 'express'];

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required'],
      unique: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Origin hub is required'],
    },
    destinationCity: {
      type: String,
      required: [true, 'Destination city is required'],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight is required'],
      min: [0.1, 'Weight must be at least 0.1 kg'],
      max: [30, 'Weight cannot exceed 30 kg'],
    },
    serviceType: {
      type: String,
      enum: { values: SERVICE_TYPES, message: '{VALUE} is not a valid service type' },
      default: 'standard',
    },
    charge: {
      type: Number,
      required: true,
      min: [0, 'Charge cannot be negative'],
    },
    status: {
      type: String,
      enum: { values: PARCEL_STATUSES, message: '{VALUE} is not a valid status' },
      default: 'booked',
    },
  },
  { timestamps: true }
);

// Compound index: serves "my parcels, newest first" (filter customerId + sort createdAt desc)
parcelSchema.index({ customerId: 1, createdAt: -1 });

const Parcel = mongoose.model('Parcel', parcelSchema);

module.exports = Parcel;
module.exports.STATUS_FLOW = STATUS_FLOW;
module.exports.PARCEL_STATUSES = PARCEL_STATUSES;
module.exports.SERVICE_TYPES = SERVICE_TYPES;
