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

export default mongoose.models.SalaryTransaction || mongoose.model("SalaryTransaction", SalaryTransactionSchema);

