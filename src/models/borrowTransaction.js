  import mongoose from "mongoose";

  const BorrowTransactionSchema = new mongoose.Schema({
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", required: true },
    amount: { type: Number, required: true, min: 0 },
    note: { type: String, default: "Borrowed from owner" },
    date: { type: Date, default: Date.now },
  }, { timestamps: true });

  export default mongoose.models.BorrowTransaction || mongoose.model("BorrowTransaction", BorrowTransactionSchema);
