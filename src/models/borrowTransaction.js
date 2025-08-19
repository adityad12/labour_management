import mongoose from "mongoose";

const BorrowTransactionSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // ✅ add this
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", required: true },
    type: { type: String, enum: ["borrow", "repay"], required: true },
    amount: { type: Number, required: true },
    note: String,
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.models.BorrowTransaction ||
  mongoose.model("BorrowTransaction", BorrowTransactionSchema);
