import mongoose from 'mongoose';

export const PRODUCT_TYPES = ['bed', 'sofa', 'table', 'fridge', 'washing_machine', 'tv'];
export const PRODUCT_CATEGORIES = ['furniture', 'appliances'];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: { type: String, enum: PRODUCT_CATEGORIES, required: true, index: true },
    type: { type: String, enum: PRODUCT_TYPES, required: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    monthlyRent: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, required: true, min: 0 },
    tenureOptions: {
      type: [{ type: Number, enum: [3, 6, 12] }],
      default: [3, 6, 12],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'Select at least one tenure option',
      },
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    totalStock: { type: Number, required: true, min: 0, default: 0 },
    image: { type: String, trim: true, default: '' },
    highlights: [{ type: String, trim: true, maxlength: 120 }],
    featured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, type: 1, isActive: 1 });

productSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Product', productSchema);
