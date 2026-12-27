
import "dotenv/config";
import mongoose from "mongoose";
import ServiceProvider from "./models/ServiceProvider.js";

const sampleServices = [
  {
    name: "Demo City Electricians",
    category: "electrician",
    description: "Demonstration electrician service.",
    phone: "9000000001",
    address: "T Nagar, Chennai, Tamil Nadu, India",
    location: {
      type: "Point",
      coordinates: [80.2337, 13.0418]
    },
    isAvailable: true,
    isVerified: true
  },
  {
    name: "Demo Community Plumbing",
    category: "plumber",
    description: "Demonstration plumbing service.",
    phone: "9000000002",
    address: "Nungambakkam, Chennai, Tamil Nadu, India",
    location: {
      type: "Point",
      coordinates: [80.2425, 13.0569]
    },
    isAvailable: true,
    isVerified: true
  },
  {
    name: "Demo Medical Centre",
    category: "hospital",
    description: "Demonstration healthcare listing.",
    phone: "9000000003",
    address: "Egmore, Chennai, Tamil Nadu, India",
    location: {
      type: "Point",
      coordinates: [80.2619, 13.0732]
    },
    isAvailable: true,
    isVerified: true
  },
  {
    name: "Demo Community Pharmacy",
    category: "pharmacy",
    description: "Demonstration pharmacy listing.",
    phone: "9000000004",
    address: "Triplicane, Chennai, Tamil Nadu, India",
    location: {
      type: "Point",
      coordinates: [80.2755, 13.0587]
    },
    isAvailable: true,
    isVerified: true
  }
];

async function seedServices() {
  try {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error("MONGODB_URI is missing from backend/.env");
    }

    await mongoose.connect(uri);

    // Remove only the previous demonstration records.
    await ServiceProvider.deleteMany({
      phone: {
        $in: sampleServices.map((service) => service.phone)
      }
    });

    await ServiceProvider.insertMany(sampleServices);

    console.log("Demo service providers inserted successfully.");
  } catch (error) {
    console.error("Seeding error:", error);
  } finally {
    await mongoose.disconnect();
  }
}

seedServices();
