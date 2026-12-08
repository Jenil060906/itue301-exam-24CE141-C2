const EventEmitter = require('events');

// Custom emitter for parcel domain events
class ParcelEvents extends EventEmitter {}

// Export ONE shared instance so the controller (emitter) and listener use the same object
const parcelEvents = new ParcelEvents();

// An emitted 'error' with no listener would crash the process, so always handle it
parcelEvents.on('error', (err) => {
  console.error(`[EVENTS] ${new Date().toISOString()} error:`, err.message);
});

module.exports = parcelEvents;
