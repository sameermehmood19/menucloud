// Shared JWT middleware. The SAME file is copied into every service that needs
// to protect routes (auth-service, restaurant-service, menu-service).
// All services must use the same JWT_SECRET.
const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing token. Send header "Authorization: Bearer <token>".' });
  }
  try {
    // payload looks like { sub: <admin id>, email: '...' }
    req.admin = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token expired, please log in again.' : 'Invalid token.';
    res.status(401).json({ error: message });
  }
}

module.exports = { requireAuth };
