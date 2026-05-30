/**
 * ============================================================================
 * EXPRESS AUTHENTICATION & AUTHORIZATION MIDDLEWARE
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. WHAT IS MIDDLEWARE in Express?
 *    In Express.js, middleware functions are like checkpoints in an assembly line. 
 *    When a request comes from the client, it passes through these functions *before* 
 *    reaching the final route handler. 
 *    A middleware receives the Request object (`req`), Response object (`res`), and a `next` 
 *    callback. If the middleware validates the request, it calls `next()` to pass control to the 
 *    next function. If validation fails (e.g., unauthorized), it terminates the request by sending 
 *    a response back (like 401 Unauthorized) and does *not* call `next()`.
 * 
 * 2. HOW DOES JWT (JSON WEB TOKEN) WORK?
 *    Instead of storing "sessions" in the server's memory, we use stateless JWTs. 
 *    When a user logs in, the server signs a token (using a private `JWT_SECRET`) containing the 
 *    user's ID. The client stores this token (usually in local storage) and attaches it to the 
 *    `Authorization` header as a "Bearer" token in every future API request:
 *    `Authorization: Bearer <token_string>`
 * 
 * 3. TOKEN DECODING AND SIGNATURE VERIFICATION:
 *    When the server receives the request, `jwt.verify()` decrypts the signature using the server's 
 *    secret key. If a hacker modified the token (like changing the role from 'student' to 'manager'), 
 *    the signature becomes invalid, and verification fails, keeping the system safe.
 * 
 * 4. ATTACHING THE USER TO THE REQUEST OBJECT:
 *    Once verified, we fetch the user's details from MySQL (excluding their encrypted password for security) 
 *    and attach the object directly to `req.user`. Now, any subsequent route handlers can access 
 *    `req.user.id` or `req.user.role` instantly!
 */

const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');

/**
 * Middleware to protect API routes. Enforces valid JWT signature and appends authenticated user data.
 */
const protect = async (req, res, next) => {
  let token;

  // 1. Check if token exists in the Authorization header and starts with "Bearer "
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Extract the raw token string by splitting "Bearer <token>"
      token = req.headers.authorization.split(' ')[1];

      // 2. Decode and verify the token signature using the secret signature key
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret123');

      // 3. Query MySQL to fetch user details (excluding password) using parameter binding for protection
      const [rows] = await query(
        `SELECT id, name, email, role, registrationNo, cnic, phone, gender, profileImage, isActive 
         FROM users 
         WHERE id = ? LIMIT 1`,
        [decoded.id]
      );

      // Check if user exists in the database
      if (!rows || rows.length === 0) {
        return res.status(401).json({ success: false, error: 'User not found in system' });
      }

      const activeUser = rows[0];

      // Check if user is marked as inactive
      if (!activeUser.isActive) {
        return res.status(401).json({ success: false, error: 'This user account has been disabled' });
      }

      // 4. Attach formatted, Mongo-compatible user object to request for downstream route usage
      req.user = dataMapper.user(activeUser);
      
      // Let the request flow proceed to the next checkpoint/handler
      return next();
    } catch (error) {
      console.error('JWT authorization error:', error.message);
      return res.status(401).json({ success: false, error: 'Not authorized, token failed' });
    }
  }

  // If no token was provided at all in headers
  if (!token) {
    return res.status(401).json({ success: false, error: 'Not authorized, no token provided' });
  }
};

/**
 * Middleware to restrict route access to specific roles (Role-Based Access Control).
 * 
 * Usage: router.get('/admin-only', protect, authorize('manager'), (req, res) => { ... })
 * 
 * @param {...string} roles - The list of allowed roles (e.g. 'manager', 'student')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    // If the attached user does not hold one of the permitted roles
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `User role '${req.user?.role || 'anonymous'}' is not authorized to access this route`,
      });
    }
    // Access approved: proceed to route handler
    next();
  };
};

module.exports = { protect, authorize };
