import mongoose from "mongoose";

const archivedWorkerSchema = new mongoose.Schema({
  originalId: { type: mongoose.Schema.Types.ObjectId, required: true },
  firstName: String,
  lastName: String,
  phone: String,
  wageType: String,
  wageAmount: Number,
  OwnerId: String,
  archivedAt: { type: Date, default: Date.now },
}, { timestamps: true });

// Archive page: this owner's archived workers, newest first.
archivedWorkerSchema.index({ OwnerId: 1, createdAt: -1 });

export default mongoose.models.ArchivedWorker || mongoose.model("ArchivedWorker", archivedWorkerSchema);
