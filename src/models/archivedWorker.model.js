import mongoose from "mongoose";

const archivedWorkerSchema = new mongoose.Schema({
  originalId: { type: mongoose.Schema.Types.ObjectId, required: true },
  firstName: String,
  lastName: String,
  phone: String,
  wageType: String,
  wageAmount: Number,
  OwnerId: mongoose.Schema.Types.ObjectId,
  archivedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.models.ArchivedWorker || mongoose.model("ArchivedWorker", archivedWorkerSchema);
