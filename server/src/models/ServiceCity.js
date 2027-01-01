import mongoose from 'mongoose';

const serviceCitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60, unique: true },
    state: { type: String, required: true, trim: true, maxlength: 60 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

serviceCitySchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('ServiceCity', serviceCitySchema);
