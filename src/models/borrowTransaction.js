import mongoose from "mongoose";

const BorrowTransactionSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true }, // ✅ add this
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", required: true },
    type: { type: String, enum: ["borrow", "repay"], required: true },
    amount: { type: Number, required: true },
    note: String,
    oldAmount: { type: Number, required: true },  // balance before transaction
    newAmount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.models.BorrowTransaction ||
  mongoose.model("BorrowTransaction", BorrowTransactionSchema);
