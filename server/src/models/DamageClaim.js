import mongoose from 'mongoose';

const damageClaimSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    itemName: { type: String, trim: true, default: '' },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    deductFromDeposit: { type: Boolean, default: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'settled'], default: 'pending', index: true },
    adminNote: { type: String, trim: true, maxlength: 1000, default: '' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

damageClaimSchema.index({ user: 1, createdAt: -1 });

damageClaimSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('DamageClaim', damageClaimSchema);
