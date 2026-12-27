import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const VALID_ROLES = ["resident", "admin", "service_provider"];

function getUserRoles(user) {
  const roleSet = new Set();

  if (user?.role && VALID_ROLES.includes(user.role)) {
    roleSet.add(user.role);
  }

  if (Array.isArray(user?.roles)) {
    for (const role of user.roles) {
      if (VALID_ROLES.includes(role)) {
        roleSet.add(role);
      }
    }
  }

  if (roleSet.size === 0) {
    roleSet.add("resident");
  }

  return Array.from(roleSet);
}

function buildAuthResponse(user, activeRole, roles) {
  const token = jwt.sign(
    {
      id: user._id.toString(),
      role: activeRole,
      roles
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: activeRole,
      roles
    }
  };
}

export async function register(req, res) {
  try {
    const { name, email, password } = req.body || {};

    if (
      !name?.trim() ||
      !email?.trim() ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: "Enter valid details and a password of at least 8 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({
      email: normalizedEmail
    });

    if (existing) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "resident",
      roles: ["resident"]
    });

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        roles: getUserRoles(user)
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Registration failed" });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const roles = getUserRoles(user);
    // On User Login, prefer "resident" when the account holds both resident and admin roles.
    const activeRole = roles.includes("resident")
      ? "resident"
      : user.role || roles[0];

    const auth = buildAuthResponse(user, activeRole, roles);

    res.json({
      message: "Login successful",
      ...auth
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Login failed" });
  }
}

export async function adminLogin(req, res) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const roles = getUserRoles(user);

    if (!roles.includes("admin")) {
      return res.status(403).json({
        message: "Administrator access required"
      });
    }

    const auth = buildAuthResponse(user, "admin", roles);

    res.json({
      message: "Admin login successful",
      ...auth
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Admin login failed" });
  }
}

export async function switchRole(req, res) {
  try {
    const requestedRole = String(req.body?.role || "").trim();

    if (!VALID_ROLES.includes(requestedRole)) {
      return res.status(400).json({
        message: "Invalid role requested"
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const roles = getUserRoles(user);

    if (!roles.includes(requestedRole)) {
      return res.status(403).json({
        message: `Your account does not have ${requestedRole} access`
      });
    }

    const auth = buildAuthResponse(user, requestedRole, roles);

    res.json({
      message: `Switched to ${requestedRole} mode`,
      ...auth
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to switch role" });
  }
}

export async function getCurrentUser(req, res) {
  try {
    const user = await User.findById(req.user.id).select(
      "name email role roles phone createdAt"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const roles = getUserRoles(user);

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: req.user.role || user.role,
        roles,
        phone: user.phone,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to load profile" });
  }
}

export async function getResidents(req, res) {
  try {
    const residents = await User.find({
      $and: [
        {
          $or: [
            { role: "resident" },
            { roles: "resident" }
          ]
        },
        { role: { $ne: "admin" } },
        { roles: { $ne: "admin" } }
      ]
    })
      .select("name email role roles createdAt")
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: residents.length,
      residents
    });
  } catch (error) {
    console.error("Get residents error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load residents"
    });
  }
}

export async function promoteResidentToAdmin(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resident ID"
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Resident not found"
      });
    }

    const roles = getUserRoles(user);

    if (!roles.includes("resident")) {
      return res.status(400).json({
        success: false,
        message: "Only resident accounts can be granted administrator access"
      });
    }

    if (roles.includes("admin")) {
      return res.status(409).json({
        success: false,
        message: "This user already has administrator access"
      });
    }

    user.roles = [...new Set([...roles, "admin"])];
    await user.save();

    return res.status(200).json({
      success: true,
      message: `${user.name} now has administrator access`,
      resident: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        roles: getUserRoles(user)
      }
    });
  } catch (error) {
    console.error("Promote resident error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to grant administrator access"
    });
  }
}
