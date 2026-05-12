const mongoose = require('mongoose');

const warehouseExitSchema = new mongoose.Schema({
  documentNumber: {
    type: String,
    required: [true, 'رقم المستند مطلوب'],
    trim: true
  },
  date: {
    type: Date,
    required: [true, 'التاريخ مطلوب']
  },
  recipient: {
    type: String,
    enum: ['director_office', 'administrative', 'technical', 'national_office'],
    required: true
  },
  recipientName: {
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
warehouseExitSchema.index({ documentNumber: 1 });
warehouseExitSchema.index({ date: -1 });
warehouseExitSchema.index({ material: 1 });
warehouseExitSchema.index({ recipient: 1 });

module.exports = mongoose.model('WarehouseExit', warehouseExitSchema);
