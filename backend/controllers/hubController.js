const Hub = require('../models/Hub');
const { cache, HUBS_CACHE_KEY } = require('../utils/cache');

async function getHubs(req, res) {
  const cached = cache.get(HUBS_CACHE_KEY);

  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({ success: true, count: cached.length, data: cached });
  }

  const hubs = await Hub.find().sort({ city: 1 }).lean();
  cache.set(HUBS_CACHE_KEY, hubs);

  res.set('X-Cache', 'MISS');
  res.status(200).json({ success: true, count: hubs.length, data: hubs });
}

async function toggleHub(req, res) {
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found' });
  }

  hub.isOperational = !hub.isOperational;
  await hub.save();

  cache.del(HUBS_CACHE_KEY);

  res.status(200).json({
    success: true,
    message: `${hub.name} is now ${hub.isOperational ? 'operational' : 'not operational'}`,
    data: hub,
  });
}

module.exports = { getHubs, toggleHub };
