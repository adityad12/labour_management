import mongoose from "mongoose";

const archivedAttendanceSchema = new mongoose.Schema({
  originalId: { type: mongoose.Schema.Types.ObjectId, required: true },
  workerId: mongoose.Schema.Types.ObjectId,
  date: Date,
  status: String,
  remarks: String,
  history: Array,
  archivedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.models.ArchivedAttendance || mongoose.model("ArchivedAttendance", archivedAttendanceSchema);
