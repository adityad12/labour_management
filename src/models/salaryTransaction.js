import mongoose from "mongoose";

const SalaryTransactionSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // must exist
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", required: true },
    type: { type: String, enum: ["credit", "debit"], required: true },
    amount: { type: Number, required: true },
    note: String,
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.models.SalaryTransaction || mongoose.model("SalaryTransaction", SalaryTransactionSchema);

