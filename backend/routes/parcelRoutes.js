const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const {
  createParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');

const router = express.Router();

// Every parcel route needs a valid JWT
router.use(authGuard);

router.post('/', authorize('customer'), validateParcel, createParcel);
router.get('/my', authorize('customer'), getMyParcels);
router.get('/', authorize('agent'), getAllParcels);
router.patch('/:id/cancel', cancelParcel); // ownership is checked inside the controller (403)
router.patch('/:id/status', authorize('agent'), updateParcelStatus);

module.exports = router;
