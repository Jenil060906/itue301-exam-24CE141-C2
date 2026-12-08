// Seeds hubs (one non-operational) and demo accounts.
// The agent account is written directly to MongoDB with role 'agent',
// because the public register endpoint always forces role 'customer'.
// Run with: npm run seed
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const hubs = [
  { name: 'Anand Central Hub', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Ahmedabad Navrangpura Hub', city: 'Ahmedabad', pincode: '380009', isOperational: true },
  { name: 'Vadodara Alkapuri Hub', city: 'Vadodara', pincode: '390007', isOperational: true },
  { name: 'Surat Ring Road Hub', city: 'Surat', pincode: '395002', isOperational: false },
];

const accounts = [
  { name: 'Ravi Agent', email: 'agent@swiftparcel.com', password: 'Agent@123', phone: '9876543210', role: 'agent' },
  { name: 'Demo Customer', email: 'customer@swiftparcel.com', password: 'Customer@123', phone: '9123456780', role: 'customer' },
];

async function seed() {
  await connectDB();

  // Upsert by name/email so the script is safe to run more than once
  for (const hub of hubs) {
    await Hub.updateOne({ name: hub.name }, { $set: hub }, { upsert: true, runValidators: true });
  }
  console.log(`Seeded ${hubs.length} hubs`);

  for (const { password, ...account } of accounts) {
    const hashed = await bcrypt.hash(password, 10);
    await Customer.updateOne(
      { email: account.email },
      { $set: { ...account, password: hashed } },
      { upsert: true, runValidators: true }
    );
    console.log(`Seeded ${account.role}: ${account.email} / ${password}`);
  }
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
