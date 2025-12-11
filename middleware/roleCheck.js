exports.roleCheck = (allowedRoles) => (req, res, next) => {
  try {
    // Debug logging
    console.log("\n--- Role Check ---");
    console.log("User:", req.user ? req.user : 'No user in request');
    console.log("Required roles:", allowedRoles);

    // Check if user exists in request
    if (!req.user) {
      console.log("❌ No user found in request");
      return res.status(401).json({ 
        success: false,
        message: "Authentication required. Please log in."
      });
    }

    // Check if user has a role
    if (!req.user.role) {
      console.log("❌ No role found for user");
      return res.status(403).json({
        success: false,
        message: "User role not found. Access denied."
      });
    }

    // Check if user's role is in the allowed roles
    if (!allowedRoles.includes(req.user.role)) {
      console.log(`❌ Access denied. User role '${req.user.role}' not in`, allowedRoles);
      return res.status(403).json({
        success: false,
        message: `Access denied. Requires one of these roles: ${allowedRoles.join(', ')}`
      });
    }

    // Role check passed
    console.log(`✅ Access granted for role: ${req.user.role}`);
    next();
  } catch (error) {
    console.error("❌ Role check error:", error);
    res.status(500).json({
      success: false,
      message: "Error checking user permissions"
    });
  }
};
