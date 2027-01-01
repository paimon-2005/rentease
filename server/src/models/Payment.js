import mongoose from 'mongoose';

export const PAYMENT_KINDS = ['rent', 'deposit', 'refund'];
export const PAYMENT_STATUSES = ['pending', 'paid', 'refunded', 'cancelled'];

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: PAYMENT_KINDS, required: true, index: true },
    label: { type: String, required: true, trim: true },
    installmentNo: { type: Number, default: 0, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: ['cash', 'upi', 'razorpay'], default: 'upi' },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'pending', index: true },
    dueDate: { type: Date, required: true, index: true },
    paidAt: { type: Date },
    refundedAt: { type: Date },
    refundMethod: { type: String, enum: ['cash', 'upi', 'razorpay'] },
    notes: { type: String, trim: true, maxlength: 400, default: '' },
    // Reserved for the Razorpay integration. Cash/UPI on delivery leaves these empty.
    gatewayOrderId: { type: String, trim: true, default: '' },
    gatewayPaymentId: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

paymentSchema.index({ order: 1, kind: 1, installmentNo: 1 });
paymentSchema.index({ status: 1, dueDate: 1 });

paymentSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Payment', paymentSchema);
