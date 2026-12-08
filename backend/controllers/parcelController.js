const crypto = require('crypto');
const Parcel = require('../models/Parcel');
const { STATUS_FLOW } = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const { calculateCharge } = require('../utils/charge');
const parcelEvents = require('../events/parcelEvents');

function generateTrackingId() {
  return `SP${Date.now()}${crypto.randomInt(1000, 10000)}`;
}

async function createParcel(req, res) {
  const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

  
  const hub = await Hub.findById(originHubId);
  if (!hub) {
    return res.status(400).json({ success: false, message: 'Origin hub does not exist' });
  }
  if (!hub.isOperational) {
    return res.status(400).json({ success: false, message: `${hub.name} is not operational right now` });
  }

  
  const charge = calculateCharge(weightKg, serviceType);

 
  const parcel = await Parcel.create({
    trackingId: generateTrackingId(),
    customerId: req.user.id,
    originHubId: hub._id,
    destinationCity: destinationCity.trim(),
    weightKg,
    serviceType,
    charge,
  });

  // Fire-and-forget event: the notification runs in the background, the response does not wait for it
  const customer = await Customer.findById(req.user.id).select('email').lean();
  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer ? customer.email : null,
  });

  res.status(201).json({ success: true, message: 'Parcel booked successfully', data: parcel });
}

// GET /api/v1/parcels/my  (Customer) - newest first, with origin hub name and city
async function getMyParcels(req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');

  res.status(200).json({ success: true, count: parcels.length, data: parcels });
}

// GET /api/v1/parcels  (Agent) - all parcels for the agent panel, optional ?status= filter
async function getAllParcels(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const parcels = await Parcel.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('originHubId', 'name city')
    .populate('customerId', 'name email');

  res.status(200).json({ success: true, count: parcels.length, data: parcels });
}

async function cancelParcel(req, res) {
  const parcel = await Parcel.findById(req.params.id);

  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }
  if (parcel.customerId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own parcels' });
  }
  if (parcel.status !== 'booked') {
    return res.status(400).json({
      success: false,
      message: `Only booked parcels can be cancelled (current status: ${parcel.status})`,
    });
  }

  // Conditional update: succeeds only if the status is still 'booked' at write time
  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel._id, status: 'booked' },
    { status: 'cancelled' },
    { returnDocument: 'after' }
  ).populate('originHubId', 'name city');

  if (!updated) {
    return res.status(409).json({ success: false, message: 'Parcel status changed meanwhile, please refresh' });
  }

  res.status(200).json({ success: true, message: 'Parcel cancelled', data: updated });
}

async function updateParcelStatus(req, res) {
  const { status } = req.body || {};

  if (!status) {
    return res.status(400).json({ success: false, message: 'status is required' });
  }

  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }

  const currentIndex = STATUS_FLOW.indexOf(parcel.status);
  const newIndex = STATUS_FLOW.indexOf(status);

  if (currentIndex === -1) {
    return res.status(400).json({ success: false, message: `A ${parcel.status} parcel cannot be updated` });
  }
  if (newIndex !== currentIndex + 1) {
    const next = STATUS_FLOW[currentIndex + 1];
    return res.status(400).json({
      success: false,
      message: next
        ? `Invalid move ${parcel.status} â†’ ${status}. Next allowed status is ${next}`
        : `Parcel is already ${parcel.status}`,
    });
  }

  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel._id, status: parcel.status },
    { status },
    { returnDocument: 'after' }
  )
    .populate('originHubId', 'name city')
    .populate('customerId', 'name email');

  if (!updated) {
    return res.status(409).json({
      success: false,
      message: 'Another agent updated this parcel first, please refresh',
    });
  }

  res.status(200).json({ success: true, message: `Parcel moved to ${status}`, data: updated });
}

module.exports = { createParcel, getMyParcels, getAllParcels, cancelParcel, updateParcelStatus };
