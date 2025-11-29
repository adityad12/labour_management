import mongoose from 'mongoose';

const WorkerSchema = new mongoose.Schema({
  OwnerId: { type: String, required: true },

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
    required: false,
    validate: {
      validator: function (v) {
        // Allow empty/null OR valid number (+country optional, 10–15 digits)
        return !v || /^\+?[1-9]\d{9,14}$/.test(v);
      },
      message: (props) =>
        `${props.value} is not a valid phone number!`,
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

  borrowedAmount: {
    type: Number,
    default: 0,
    min: 0,
  },

  dueSalary: {
    type: Number,
    default: 0,
    min: 0,
  },


}, { timestamps: true });


// ✅ NEW: Proper unique index (NULL values allowed)
WorkerSchema.index(
  { phone: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: {
      phone: { $exists: true, $ne: null }
    }
  }
);

export default mongoose.models.Worker ||
  mongoose.model('Worker', WorkerSchema);
