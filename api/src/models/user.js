import { Schema, model } from "mongoose";

// About a quarter of a second per hash: unnoticeable at login, slow for guessing.
export const BCRYPT_COST = 12;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be 2 to 100 characters"],
      maxlength: [100, "Name must be 2 to 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      // MongoDB refuses a second account with the same email (E11000).
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, "Email must be 254 characters or fewer"],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email must look like name@example.com"],
    },
    // Only the bcrypt hash is stored, never the password itself.
    passwordHash: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (doc, ret) => {
        delete ret._id;
        // The hash never leaves the API.
        delete ret.passwordHash;
      },
    },
  },
);

// Users log in with their name, so two accounts can't share one. "Ava" and "ava"
// count as the same name: the index compares letters without case (strength 2).
export const NAME_COLLATION = { locale: "en", strength: 2 };
userSchema.index({ name: 1 }, { unique: true, collation: NAME_COLLATION });

export const User = model("User", userSchema);
