import mongoose from 'mongoose';

const disputeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      enum: ['damage', 'refund', 'billing', 'service', 'other'],
      default: 'other',
    },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    status: { type: String, enum: ['open', 'under_review', 'resolved', 'rejected'], default: 'open', index: true },
    resolution: { type: String, trim: true, maxlength: 1000, default: '' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

disputeSchema.index({ user: 1, createdAt: -1 });

disputeSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Dispute', disputeSchema);
