
import jwt from "jsonwebtoken";

export function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const token = header.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = decoded;
    next();

  } catch {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
}

export function optionalAuthenticate(req, _res, next) {
  try {
    const header = req.headers.authorization;

    if (header?.startsWith("Bearer ")) {
      const token = header.split(" ")[1];
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    }
  } catch {
    req.user = undefined;
  }

  next();
}

export function adminOnly(req, res, next) {
  const isAdmin =
    req.user?.role === "admin" ||
    req.user?.roles?.includes("admin");

  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      message: "Administrator access required"
    });
  }

  next();
}

 
