const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

const parcelEvents = new ParcelEvents();

parcelEvents.on('error', (err) => {
  console.error(`[EVENTS] ${new Date().toISOString()} error:`, err.message);
});

module.exports = parcelEvents;
