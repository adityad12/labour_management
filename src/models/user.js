// src/models/user.model.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true,
    trim: true,
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
  },
  organisation: {
    type: String,
    default: "", // default empty string
  },
  phone: {
    type: String,
    validate: {
      validator: function (v) {
        // Only validate if phone is provided (non-empty)
        return !v || /^\+?[1-9]\d{9,14}$/.test(v);
      },
      message: (props) => `${props.value} is not a valid phone number!`,
    },
    default: "", // allow empty string
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    validate: {
      validator: function (v) {
        return /^\S+@\S+\.\S+$/.test(v);
      },
      message: (props) => `${props.value} is not a valid email!`,
    },
  },
  password: {
    type: String,
    validate: {
      validator: function (v) {
        // Only validate if password is provided (non-empty)
        return !v || /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,}$/.test(v);
      },
      message: "Password must be at least 12 characters, include 1 uppercase, 1 lowercase, and 1 number",
    },
    default: "", // allow empty string
  },

  // 🔑 For reset password
  resetPasswordToken: {
    type: String,
    default: null,
  },
  resetPasswordExpiry: {
    type: Date,
    default: null,
  },

  // 🔑 For email verification
  isVerified: {
    type: Boolean,
    default: false,
  },
  verificationToken: {
    type: String,
    default: null,
  },
  verificationExpiry: {
    type: Date,
    default: null,
  },
});

export default mongoose.models.User || mongoose.model("User", UserSchema);
