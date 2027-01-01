import mongoose from 'mongoose';

const maintenanceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    itemName: { type: String, trim: true, default: '' },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      enum: ['repair', 'replacement', 'inspection', 'other'],
      default: 'repair',
    },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    preferredDate: { type: Date },
    status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open', index: true },
    adminNote: { type: String, trim: true, maxlength: 1000, default: '' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

maintenanceSchema.index({ user: 1, createdAt: -1 });

maintenanceSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('MaintenanceRequest', maintenanceSchema);
