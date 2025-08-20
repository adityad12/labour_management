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
  },
  phone: {
    type: String,
    required: true,
    validate: {
      validator: function (v) {
        // Allows optional +country code, 10–15 digits
        return /^\+?[1-9]\d{9,14}$/.test(v);
      },
      message: (props) => `${props.value} is not a valid phone number!`,
    },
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
    required: true,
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
