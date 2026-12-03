import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema({
  workerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Worker",
    required: true,
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ["present", "absent", "half"],
    required: true,
  },
  locked: { // 🔹 new field
    type: Boolean,
    default: false,
  },
  history: [
    {
      changedBy: { type: String, required: true }, // owner/admin id
      oldStatus: { type: String, enum: ["present", "absent", "half"] },
      newStatus: { type: String, enum: ["present", "absent", "half"] },
      changedAt: { type: Date, default: Date.now },
    },
  ],
}, { timestamps: true });

// Almost every query is "this worker (or these workers) on this day / range".
// A compound index on (workerId, date) answers those without scanning the
// whole collection. Mongoose creates it automatically on startup (autoIndex).
attendanceSchema.index({ workerId: 1, date: 1 });

export default mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);
