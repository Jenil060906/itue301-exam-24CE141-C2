const NodeCache = require('node-cache');

// One in-process cache shared by the whole app. stdTTL is in seconds.
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

// Single key for the hub list, so invalidation is one cache.del(HUBS_CACHE_KEY)
const HUBS_CACHE_KEY = 'hubs:all';

module.exports = { cache, HUBS_CACHE_KEY };
