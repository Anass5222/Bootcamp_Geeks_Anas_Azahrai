
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import {
  User,
  Student,
  Teacher
} from "./models/index.js";

const accounts = [
  {
    name: "Administrator Demo",
    email: "admin@example.com",
    password: "Admin123!",
    role: "admin"
  },
  {
    name: "Adam Student",
    email: "student.demo@example.com",
    password: "Student123!",
    role: "student",
    firstName: "Adam",
    lastName: "Student"
  },
  {
    name: "Sara Teacher",
    email: "teacher.demo@example.com",
    password: "Teacher123!",
    role: "teacher",
    firstName: "Sara",
    lastName: "Teacher"
  }
];

async function createAccount(account) {
  const passwordHash = await bcrypt.hash(
    account.password,
    12
  );

  const user = await User.findOneAndUpdate(
    { email: account.email },
    {
      $set: {
        name: account.name,
        email: account.email,
        password: passwordHash,
        role: account.role,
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

  if (account.role === "student") {
    await Student.findOneAndUpdate(
      { email: account.email },
      {
        $set: {
          userId: user._id,
          firstName: account.firstName,
          lastName: account.lastName,
          email: account.email,
          status: "active"
        }
      },
      {
        upsert: true,
        new: true,
        runValidators: true
      }
    );
  }

  if (account.role === "teacher") {
    await Teacher.findOneAndUpdate(
      { email: account.email },
      {
        $set: {
          userId: user._id,
          firstName: account.firstName,
          lastName: account.lastName,
          email: account.email,
          specialization: "Computer Science",
          department: "IT",
          status: "active"
        }
      },
      {
        upsert: true,
        new: true,
        runValidators: true
      }
    );
  }

  console.log(`Compte ${account.role} créé ou mis à jour.`);
}

async function main() {
  try {
    const uri =
      process.env.MONGODB_URI || process.env.MONGO_URI;

    if (!uri) {
      throw new Error("MongoDB URI introuvable.");
    }

    await mongoose.connect(uri);

    console.log("MongoDB connecté.");

    for (const account of accounts) {
      await createAccount(account);
    }

    console.log("\n===== COMPTES DE TEST PRÊTS =====");

    for (const account of accounts) {
      console.log(
        `${account.role}: ${account.email} / ${account.password}`
      );
    }

  } catch (error) {
    console.error("SEED ERROR:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
