// Role check, used after authGuard: authorize('agent') or authorize('agent', 'admin')
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied: requires role ${roles.join(' or ')}`,
      });
    }
    next();
  };
}

module.exports = authorize;
