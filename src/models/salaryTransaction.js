import mongoose from "mongoose";

const SalaryTransactionSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true }, // must exist
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", required: true },
    type: { type: String, enum: ["credit", "debit"], required: true },
    amount: { type: Number, required: true },
    note: String,
    oldBalance: { type: Number, required: true }, 
    newBalance: { type: Number, required: true },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Owner-wide lists (ledger, payouts, dashboard) newest first,
// and one worker's history newest first.
SalaryTransactionSchema.index({ ownerId: 1, date: -1 });
SalaryTransactionSchema.index({ workerId: 1, date: -1 });

export default mongoose.models.SalaryTransaction || mongoose.model("SalaryTransaction", SalaryTransactionSchema);

