const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

function signToken(customer) {
  return jwt.sign({ id: customer._id.toString(), role: customer.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
}

function toPublicCustomer(customer) {
  return {
    id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
  };
}

async function register(req, res) {
  const { name, email, password, phone } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'name, email and password are required' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const customer = await Customer.create({
    name,
    email,
    phone: phone || undefined,
    password: hashedPassword,
    role: 'customer',
  });

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    token: signToken(customer),
    customer: toPublicCustomer(customer),
  });
}

async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'email and password are required' });
  }

  const customer = await Customer.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

  const valid = customer && (await bcrypt.compare(String(password), customer.password));
  if (!valid) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token: signToken(customer),
    customer: toPublicCustomer(customer),
  });
}

module.exports = { register, login };
