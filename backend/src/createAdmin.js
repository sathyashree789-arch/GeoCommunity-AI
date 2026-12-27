import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "./models/User.js";

async function createOrPromoteAdmin() {
  const mongoUri = process.env.MONGODB_URI;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Administrator";

  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing");
  }

  if (!email) {
    throw new Error("Set ADMIN_EMAIL before running this script.");
  }

  await mongoose.connect(mongoUri);

  const existing = await User.findOne({ email });

  if (existing) {
    const validRoles = ["resident", "admin", "service_provider"];
    const mergedRoles = new Set(["resident", "admin"]);

    if (Array.isArray(existing.roles)) {
      for (const r of existing.roles) {
        if (validRoles.includes(r)) mergedRoles.add(r);
      }
    }

    if (existing.role && validRoles.includes(existing.role)) {
      mergedRoles.add(existing.role);
    }

    existing.role = "admin";
    existing.roles = Array.from(mergedRoles);

    if (password) {
      if (password.length < 8) {
        throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
      }
      existing.password = await bcrypt.hash(password, 12);
    }

    if (process.env.ADMIN_NAME?.trim()) {
      existing.name = name;
    }

    await existing.save();
    console.log(
      `Updated ${email} with roles: ${existing.roles.join(", ")}`
    );
  } else {
    if (!password || password.length < 8) {
      throw new Error(
        "User does not exist yet. Set ADMIN_PASSWORD (min 8 characters) to create it."
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
      roles: ["resident", "admin"]
    });
    console.log(
      `Created ${email} with roles: resident, admin`
    );
  }
}

createOrPromoteAdmin()
  .catch((error) => {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
