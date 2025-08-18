import mongoose from 'mongoose';

const WorkerSchema = new mongoose.Schema({
  OwnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User", // or your user collection/model
    required: true,
  },

  firstName: {
    type: String,
    required: true,
  },

  lastName: {
    type: String,
    required: true,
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

  wageType: {
    type: String,
    enum: ["daily", "monthly"],
    required: true,
  },

  wageAmount: {
    type: Number,
    required: true,
    min: 0,
  },

  borrowedAmount: {  // New field
    type: Number,
    default: 0,
    min: 0,
  },

}, { timestamps: true });

export default mongoose.models.Worker || mongoose.model('Worker', WorkerSchema);
