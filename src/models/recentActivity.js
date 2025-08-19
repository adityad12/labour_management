// models/recentActivity.js
import mongoose from "mongoose";

const recentActivitySchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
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

// Prevent model overwrite in dev
export default mongoose.models.RecentActivity ||
  mongoose.model("RecentActivity", recentActivitySchema);
