const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema({
  material: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    required: true
  },
  materialName: {
    type: String,
    required: true
  },
  systemStock: {
    type: Number,
    required: true
  },
  physicalStock: {
    type: Number,
    required: true
  },
  difference: {
    type: Number,
    default: 0
  },
  notes: {
    type: String
  }
});

const inventorySchema = new mongoose.Schema({
  inventoryNumber: {
    type: String,
    required: true,
    unique: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  type: {
    type: String,
    enum: ['full', 'partial', 'random'],
    default: 'full'
  },
  items: [inventoryItemSchema],
  totalItems: {
    type: Number,
    default: 0
  },
  totalDifferences: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'cancelled'],
    default: 'in_progress'
  },
  notes: {
    type: String
  },
  conductedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  conductedByName: {
    type: String,
    required: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedByName: {
    type: String
  },
  completedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// فهارس
inventorySchema.index({ inventoryNumber: 1 });
inventorySchema.index({ date: -1 });
inventorySchema.index({ status: 1 });

module.exports = mongoose.model('Inventory', inventorySchema);
