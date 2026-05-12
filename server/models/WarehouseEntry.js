const mongoose = require('mongoose');

const warehouseEntrySchema = new mongoose.Schema({
  documentNumber: {
    type: String,
    required: [true, 'رقم المستند مطلوب'],
    trim: true
  },
  date: {
    type: Date,
    required: [true, 'التاريخ مطلوب']
  },
  supplier: {
    type: String,
    enum: ['national_office', 'donations', 'purchases'],
    required: true
  },
  supplierName: {
    type: String,
    required: true
  },
  material: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    required: true
  },
  materialName: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: [true, 'الكمية مطلوبة'],
    min: [1, 'الكمية يجب أن تكون أكبر من صفر']
  },
  unit: {
    type: String,
    required: true
  },
  notes: {
    type: String,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdByName: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// فهارس للبحث
warehouseEntrySchema.index({ documentNumber: 1 });
warehouseEntrySchema.index({ date: -1 });
warehouseEntrySchema.index({ material: 1 });
warehouseEntrySchema.index({ supplier: 1 });

module.exports = mongoose.model('WarehouseEntry', warehouseEntrySchema);
