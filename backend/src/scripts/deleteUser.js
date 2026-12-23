import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import connectToDB from "../db/db.js";
import User from "../models/user.model.js";
import redisClient from "../config/redisClient.js";

const target = process.argv[2]?.trim();

if (!target) {
  console.error("Usage: node src/scripts/deleteUser.js <user-email-or-id>");
  process.exit(1);
}

const run = async () => {
  await connectToDB();

  const query = mongoose.isValidObjectId(target)
    ? { _id: target }
    : { email: target.toLowerCase() };

  const deleted = await User.findOneAndDelete(query);

  if (!deleted) {
    console.error(`No user found for "${target}"`);
    process.exitCode = 1;
  } else {
    console.log(
      `Deleted user ${deleted.email} (${deleted._id}) and all associated data.`,
    );
  }

  await redisClient.quit().catch(() => {});
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error("Delete user script failed:", err.message);
  process.exit(1);
});
