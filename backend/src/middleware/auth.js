const jwt = require('jsonwebtoken');

// Verifies "Authorization: Bearer <token>" and attaches the payload to req.user
// ({ lab_id, lab_name, access_level }).
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Restricts a route to the given access levels, e.g. requireAccess('verified', 'admin').
// Must run after requireAuth.
function requireAccess(...levels) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    if (!levels.includes(req.user.access_level)) {
      return res.status(403).json({
        error: `Forbidden: requires access level ${levels.join(' or ')}`,
      });
    }
    next();
  };
}

module.exports = { requireAuth, requireAccess };
