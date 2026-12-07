
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "./models/index.js";

async function main() {
  try {
    const mongoUri =
      process.env.MONGODB_URI || process.env.MONGO_URI;

    if (!mongoUri) {
      throw new Error("MongoDB URI introuvable dans .env");
    }

    await mongoose.connect(mongoUri);

    const email = (
      process.env.TEST_ADMIN_EMAIL || "admin@example.com"
    ).toLowerCase().trim();

    const password =
      process.env.TEST_ADMIN_PASSWORD || "Admin123!";

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name: "Administrator Demo",
          email,
          password: hashedPassword,
          role: "admin",
          isActive: true
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    console.log("\nADMINISTRATEUR PRET");
    console.log("----------------------------");
    console.log("Email :", admin.email);
    console.log("Role :", admin.role);
    console.log("Mot de passe :", password);
    console.log("----------------------------");

  } catch (error) {
    console.error("Seed admin error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
