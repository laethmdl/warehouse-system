const express = require('express');
const { body, validationResult } = require('express-validator');
const WarehouseEntry = require('../models/WarehouseEntry');
const Material = require('../models/Material');
const Stock = require('../models/Stock');
const Alert = require('../models/Alert');
const { protect, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/auditLog');

const router = express.Router();

router.use(protect);

// دالة مساعدة لتحديث المخزون
const updateStockOnEntry = async (materialId, quantity) => {
  const stock = await Stock.findOne({ material: materialId });
  if (stock) {
    stock.currentStock += quantity;
    stock.totalIn += quantity;
    stock.lastEntryDate = new Date();
    await stock.save();
    return stock.currentStock;
  }
  return 0;
};

// دالة مساعدة لعكس تحديث المخزون (عند التعديل أو الحذف)
const reverseStockOnEntry = async (materialId, quantity) => {
  const stock = await Stock.findOne({ material: materialId });
  if (stock) {
    stock.currentStock -= quantity;
    stock.totalIn -= quantity;
    await stock.save();
  }
};

// الحصول على جميع الإدخالات
router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, supplier, material, search, page = 1, limit = 50 } = req.query;
    
    let query = {};

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    if (supplier) {
      query.supplier = supplier;
    }

    if (material) {
      query.material = material;
    }

    if (search) {
      query.$or = [
        { documentNumber: { $regex: search, $options: 'i' } },
        { materialName: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const entries = await WarehouseEntry.find(query)
      .populate('material', 'name unit code')
      .populate('createdBy', 'name')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await WarehouseEntry.countDocuments(query);

    res.json({
      success: true,
      count: entries.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: entries
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على الإدخالات',
      error: error.message
    });
  }
});

// الحصول على إدخال واحد
router.get('/:id', async (req, res) => {
  try {
    const entry = await WarehouseEntry.findById(req.params.id)
      .populate('material', 'name unit code barcode')
      .populate('createdBy', 'name username');

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'المستند غير موجود'
      });
    }

    res.json({
      success: true,
      data: entry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على المستند',
      error: error.message
    });
  }
});

// إنشاء إدخال جديد
router.post('/', [
  body('documentNumber').notEmpty().withMessage('رقم المستند مطلوب'),
  body('date').isISO8601().withMessage('تاريخ غير صالح'),
  body('supplier').isIn(['national_office', 'donations', 'purchases']).withMessage('الجهة المجهزة غير صالحة'),
  body('material').isMongoId().withMessage('المادة مطلوبة'),
  body('quantity').isFloat({ min: 0.01 }).withMessage('الكمية يجب أن تكون أكبر من صفر')
], auditLog('CREATE', 'entry', (req, res) => res.data && res.data._id, (req, res) => res.data && res.data.documentNumber), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { documentNumber, date, supplier, material, quantity, unit, notes } = req.body;

    // التحقق من وجود المادة
    const materialDoc = await Material.findById(material);
    if (!materialDoc) {
      return res.status(404).json({
        success: false,
        message: 'المادة غير موجودة'
      });
    }

    const supplierNames = {
      national_office: 'مكتب وطني',
      donations: 'مهدات',
      purchases: 'مشتريات'
    };

    const entry = await WarehouseEntry.create({
      documentNumber,
      date: new Date(date),
      supplier,
      supplierName: supplierNames[supplier],
      material,
      materialName: materialDoc.name,
      quantity: parseFloat(quantity),
      unit: unit || materialDoc.unit,
      notes,
      createdBy: req.user._id,
      createdByName: req.user.name
    });

    // تحديث المخزون
    const newStock = await updateStockOnEntry(material, parseFloat(quantity));

    // التحقق من تجاوز المخزون الأقصى (إذا كان محدداً)
    // وإنشاء تنبيه إذا لزم الأمر
    
    res.status(201).json({
      success: true,
      data: entry,
      currentStock: newStock
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في إنشاء المستند',
      error: error.message
    });
  }
});

// تحديث إدخال
router.put('/:id', auditLog('UPDATE', 'entry', null, (req, res) => res.data && res.data.documentNumber), async (req, res) => {
  try {
    const { documentNumber, date, supplier, material, quantity, unit, notes } = req.body;
    
    const existingEntry = await WarehouseEntry.findById(req.params.id);
    if (!existingEntry) {
      return res.status(404).json({
        success: false,
        message: 'المستند غير موجود'
      });
    }

    // عكس الكمية القديمة من المخزون
    await reverseStockOnEntry(existingEntry.material, existingEntry.quantity);

    // التحقق من وجود المادة الجديدة
    let materialName = existingEntry.materialName;
    if (material && material !== existingEntry.material.toString()) {
      const materialDoc = await Material.findById(material);
      if (!materialDoc) {
        // إعادة الكمية القديمة في حالة الفشل
        await updateStockOnEntry(existingEntry.material, existingEntry.quantity);
        return res.status(404).json({
          success: false,
          message: 'المادة غير موجودة'
        });
      }
      materialName = materialDoc.name;
    }

    const supplierNames = {
      national_office: 'مكتب وطني',
      donations: 'مهدات',
      purchases: 'مشتريات'
    };

    const updatedEntry = await WarehouseEntry.findByIdAndUpdate(
      req.params.id,
      {
        documentNumber,
        date: date ? new Date(date) : existingEntry.date,
        supplier: supplier || existingEntry.supplier,
        supplierName: supplier ? supplierNames[supplier] : existingEntry.supplierName,
        material: material || existingEntry.material,
        materialName,
        quantity: quantity ? parseFloat(quantity) : existingEntry.quantity,
        unit: unit || existingEntry.unit,
        notes: notes !== undefined ? notes : existingEntry.notes
      },
      { new: true, runValidators: true }
    );

    // إضافة الكمية الجديدة للمخزون
    const materialId = material || existingEntry.material;
    const newQuantity = quantity ? parseFloat(quantity) : existingEntry.quantity;
    const newStock = await updateStockOnEntry(materialId, newQuantity);

    res.json({
      success: true,
      data: updatedEntry,
      currentStock: newStock
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في تحديث المستند',
      error: error.message
    });
  }
});

// حذف إدخال (Admin فقط)
router.delete('/:id', authorize('admin'), auditLog('DELETE', 'entry', null, (req, res) => res.data && res.data.documentNumber), async (req, res) => {
  try {
    const entry = await WarehouseEntry.findById(req.params.id);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'المستند غير موجود'
      });
    }

    // عكس الكمية من المخزون
    await reverseStockOnEntry(entry.material, entry.quantity);

    await entry.deleteOne();

    res.json({
      success: true,
      message: 'تم حذف المستند بنجاح'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في حذف المستند',
      error: error.message
    });
  }
});

module.exports = router;
