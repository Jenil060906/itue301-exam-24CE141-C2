const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { getHubs, toggleHub } = require('../controllers/hubController');

const router = express.Router();

router.get('/', getHubs); // Public
router.patch('/:id', authGuard, authorize('agent'), toggleHub); // Agent

module.exports = router;
