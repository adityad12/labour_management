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

// Ledger / dashboard (by date), borrow page (by createdAt), worker history.
BorrowTransactionSchema.index({ ownerId: 1, date: -1 });
BorrowTransactionSchema.index({ ownerId: 1, createdAt: -1 });
BorrowTransactionSchema.index({ workerId: 1, date: -1 });

export default mongoose.models.BorrowTransaction ||
  mongoose.model("BorrowTransaction", BorrowTransactionSchema);
