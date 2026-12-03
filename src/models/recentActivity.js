// models/recentActivity.js
import mongoose from "mongoose";

const recentActivitySchema = new mongoose.Schema({
  ownerId: { type: String, required: true },
  workerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Worker",
    required: false, // in case worker is deleted, you still keep the record
  },
  type: {
    type: String,
    enum: ["worker_added", "worker_deleted", "worker_archived"],
    required: true,
  },
  note: {
    type: String,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

// Dashboard feed: this owner's newest events.
recentActivitySchema.index({ ownerId: 1, date: -1 });

// Prevent model overwrite in dev
export default mongoose.models.RecentActivity ||
  mongoose.model("RecentActivity", recentActivitySchema);
