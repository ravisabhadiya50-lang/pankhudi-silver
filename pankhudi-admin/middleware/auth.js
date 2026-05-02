const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const token = req.cookies?.adminToken || req.headers?.authorization?.split(' ')[1];

  if (!token) {
    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(401).json({ success: false, message: 'Unauthorized. Please login.' });
    }
    return res.redirect('/admin/login');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (err) {
    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(401).json({ success: false, message: 'Token expired or invalid.' });
    }
    res.clearCookie('adminToken');
    return res.redirect('/admin/login');
  }
};

const guestMiddleware = (req, res, next) => {
  const token = req.cookies?.adminToken;
  if (token) {
    try {
      jwt.verify(token, process.env.JWT_SECRET);
      return res.redirect('/admin/dashboard');
    } catch (_) {}
  }
  next();
};

module.exports = { authMiddleware, guestMiddleware };
