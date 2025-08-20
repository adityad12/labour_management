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
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // owner/admin id
      oldStatus: { type: String, enum: ["present", "absent", "half"] },
      newStatus: { type: String, enum: ["present", "absent", "half"] },
      changedAt: { type: Date, default: Date.now },
    },
  ],
}, { timestamps: true });

export default mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);
