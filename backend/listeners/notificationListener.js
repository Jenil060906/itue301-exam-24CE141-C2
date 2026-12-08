const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates sending an SMS that takes 2 seconds
async function sendBookingSms({ trackingId, destinationCity, email }) {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} -> ${email} | ${trackingId} to ${destinationCity}`);
    await delay(2000);
    console.log(`[NOTIFY] done  ${new Date().toISOString()} -> SMS sent for ${trackingId}`);
  } catch (err) {
    // Errors are caught and logged: a failed notification must never crash the server
    console.error(`[NOTIFY] failed ${new Date().toISOString()} for ${trackingId}:`, err.message);
  }
}

// EventEmitter calls listeners synchronously inside emit(), so setImmediate
// explicitly defers the work until after the current request handler finishes.
parcelEvents.on('parcel-booked', (payload) => {
  setImmediate(() => {
    sendBookingSms(payload);
  });
});
