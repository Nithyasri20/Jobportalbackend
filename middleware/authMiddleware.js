const jwt = require("jsonwebtoken");

// TOKEN VERIFY MIDDLEWARE
exports.authMiddleware = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1]; // "Bearer tokenvalue"

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
    // Make sure we have both id and _id for compatibility
    req.user = {
      ...decoded,
      _id: decoded.id,  // Add _id for mongoose
      id: decoded.id    // Keep id for consistency
    };
    next();
  } catch (error) {
    console.error('JWT Verification Error:', error);
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

// ROLE-BASED ACCESS
exports.roleCheck = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}` 
      });
    }
    next();
  };
};