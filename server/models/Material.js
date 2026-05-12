const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'اسم المادة مطلوب'],
    trim: true,
    unique: true
  },
  unit: {
    type: String,
    required: [true, 'الوحدة مطلوبة'],
    trim: true
  },
  code: {
    type: String,
    unique: true,
    sparse: true
  },
  barcode: {
    type: String,
    unique: true,
    sparse: true
  },
  minStock: {
    type: Number,
    default: 0,
    min: 0
  },
  currentStock: {
    type: Number,
    default: 0,
    min: 0
  },
  description: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// فهرس للبحث
materialSchema.index({ name: 'text', code: 'text', barcode: 'text' });

module.exports = mongoose.model('Material', materialSchema);
