const jwt = require('jsonwebtoken');

// Verifies "Authorization: Bearer <token>" and attaches req.user = { id, role }.
// Returns 401 when the token is missing, invalid or expired.
function authGuard(req, res, next) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required: missing Bearer token' });
  }

  const token = header.slice(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Invalid token';
    return res.status(401).json({ success: false, message });
  }
}

module.exports = authGuard;
