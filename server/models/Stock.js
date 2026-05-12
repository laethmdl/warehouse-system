const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema({
  material: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    required: true,
    unique: true
  },
  currentStock: {
    type: Number,
    default: 0,
    min: 0
  },
  totalIn: {
    type: Number,
    default: 0
  },
  totalOut: {
    type: Number,
    default: 0
  },
  lastEntryDate: {
    type: Date
  },
  lastExitDate: {
    type: Date
  },
  lastInventoryDate: {
    type: Date
  },
  inventoryCount: {
    type: Number,
    default: 0
  },
  difference: {
    type: Number,
    default: 0
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// فهرس
stockSchema.index({ material: 1 });

module.exports = mongoose.model('Stock', stockSchema);
