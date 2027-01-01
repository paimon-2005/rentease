import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'active',
  'return_requested',
  'returned',
  'cancelled',
];

export const DELIVERY_SLOTS = ['morning', 'afternoon', 'evening'];
export const PAYMENT_METHODS = ['cash', 'upi'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    category: { type: String, default: '' },
    type: { type: String, default: '' },
    qty: { type: Number, required: true, min: 1, max: 10 },
    monthlyRent: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true, maxlength: 160 },
    line2: { type: String, trim: true, maxlength: 160, default: '' },
    city: { type: String, required: true, trim: true, maxlength: 60 },
    state: { type: String, required: true, trim: true, maxlength: 60 },
    pincode: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'An order needs at least one item',
      },
    },
    tenureMonths: { type: Number, required: true, enum: [3, 6, 12, 15, 18, 21, 24, 27, 30, 33, 36] },
    monthlyTotal: { type: Number, required: true, min: 0 },
    depositTotal: { type: Number, required: true, min: 0 },
    contractValue: { type: Number, required: true, min: 0 },
    deliveryAddress: { type: addressSchema, required: true },
    deliveryDate: { type: Date, required: true, index: true },
    deliverySlot: { type: String, enum: DELIVERY_SLOTS, required: true },
    deliveryNotes: { type: String, trim: true, maxlength: 400, default: '' },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'upi' },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending', index: true },
    rentalStart: { type: Date },
    rentalEnd: { type: Date },
    pickupDate: { type: Date, index: true },
    pickupSlot: { type: String, enum: DELIVERY_SLOTS },
    returnRequestedAt: { type: Date },
    returnedAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true, maxlength: 300, default: '' },
    extensionCount: { type: Number, default: 0, min: 0 },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, deliveryDate: 1 });
orderSchema.index({ status: 1, pickupDate: 1 });

orderSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Order', orderSchema);
