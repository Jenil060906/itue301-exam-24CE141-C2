const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function sendBookingSms({ trackingId, destinationCity, email }) {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} -> ${email} | ${trackingId} to ${destinationCity}`);
    await delay(2000);
    console.log(`[NOTIFY] done  ${new Date().toISOString()} -> SMS sent for ${trackingId}`);
  } catch (err) {

    console.error(`[NOTIFY] failed ${new Date().toISOString()} for ${trackingId}:`, err.message);
  }
}

parcelEvents.on('parcel-booked', (payload) => {
  setImmediate(() => {
    sendBookingSms(payload);
  });
});
