const express = require('express');
const { body, validationResult } = require('express-validator');
const WarehouseExit = require('../models/WarehouseExit');
const Material = require('../models/Material');
const Stock = require('../models/Stock');
const Alert = require('../models/Alert');
const { protect, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/auditLog');

const router = express.Router();

router.use(protect);

// دالة مساعدة لتحديث المخزون
const updateStockOnExit = async (materialId, quantity) => {
  const stock = await Stock.findOne({ material: materialId });
  if (stock) {
    // التحقق من توفر الكمية
    if (stock.currentStock < quantity) {
      throw new Error('الكمية المطلوبة غير متوفرة في المخزون');
    }
    
    stock.currentStock -= quantity;
    stock.totalOut += quantity;
    stock.lastExitDate = new Date();
    await stock.save();
    
    return {
      currentStock: stock.currentStock,
      materialId: stock.material
    };
  }
  throw new Error('لا يوجد مخزون لهذه المادة');
};

// دالة مساعدة لعكس تحديث المخزون
const reverseStockOnExit = async (materialId, quantity) => {
  const stock = await Stock.findOne({ material: materialId });
  if (stock) {
    stock.currentStock += quantity;
    stock.totalOut -= quantity;
    await stock.save();
  }
};

// دالة لإنشاء تنبيه منخفض المخزون
const createLowStockAlert = async (materialId, materialName, currentStock, minStock) => {
  if (currentStock <= minStock) {
    await Alert.create({
      type: 'low_stock',
      severity: currentStock === 0 ? 'critical' : 'high',
      title: 'نفاد المخزون',
      message: `المادة "${materialName}" وصلت للحد الأدنى. المخزون الحالي: ${currentStock}`,
      material: materialId,
      materialName,
      currentValue: currentStock,
      thresholdValue: minStock
    });
  }
};

// الحصول على جميع الإخراجات
router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, recipient, material, search, page = 1, limit = 50 } = req.query;
    
    let query = {};

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    if (recipient) {
      query.recipient = recipient;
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

    const exits = await WarehouseExit.find(query)
      .populate('material', 'name unit code')
      .populate('createdBy', 'name')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await WarehouseExit.countDocuments(query);

    res.json({
      success: true,
      count: exits.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: exits
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على الإخراجات',
      error: error.message
    });
  }
});

// الحصول على إخراج واحد
router.get('/:id', async (req, res) => {
  try {
    const exit = await WarehouseExit.findById(req.params.id)
      .populate('material', 'name unit code barcode')
      .populate('createdBy', 'name username');

    if (!exit) {
      return res.status(404).json({
        success: false,
        message: 'المستند غير موجود'
      });
    }

    res.json({
      success: true,
      data: exit
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على المستند',
      error: error.message
    });
  }
});

// إنشاء إخراج جديد
router.post('/', [
  body('documentNumber').notEmpty().withMessage('رقم المستند مطلوب'),
  body('date').isISO8601().withMessage('تاريخ غير صالح'),
  body('recipient').isIn(['director_office', 'administrative', 'technical', 'national_office']).withMessage('الجهة المستلمة غير صالحة'),
  body('material').isMongoId().withMessage('المادة مطلوبة'),
  body('quantity').isFloat({ min: 0.01 }).withMessage('الكمية يجب أن تكون أكبر من صفر')
], auditLog('CREATE', 'exit', (req, res) => res.data && res.data._id, (req, res) => res.data && res.data.documentNumber), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { documentNumber, date, recipient, material, quantity, unit, notes } = req.body;

    // التحقق من وجود المادة
    const materialDoc = await Material.findById(material);
    if (!materialDoc) {
      return res.status(404).json({
        success: false,
        message: 'المادة غير موجودة'
      });
    }

    const recipientNames = {
      director_office: 'مكتب مدير',
      administrative: 'الإداري',
      technical: 'الفني',
      national_office: 'مكتب وطني'
    };

    // تحديث المخزون (مع التحقق من التوفر)
    let stockUpdate;
    try {
      stockUpdate = await updateStockOnExit(material, parseFloat(quantity));
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    const exit = await WarehouseExit.create({
      documentNumber,
      date: new Date(date),
      recipient,
      recipientName: recipientNames[recipient],
      material,
      materialName: materialDoc.name,
      quantity: parseFloat(quantity),
      unit: unit || materialDoc.unit,
      notes,
      createdBy: req.user._id,
      createdByName: req.user.name
    });

    // إنشاء تنبيه إذا وصل المخزون للحد الأدنى
    await createLowStockAlert(
      material,
      materialDoc.name,
      stockUpdate.currentStock,
      materialDoc.minStock
    );

    res.status(201).json({
      success: true,
      data: exit,
      currentStock: stockUpdate.currentStock
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في إنشاء المستند',
      error: error.message
    });
  }
});

// تحديث إخراج
router.put('/:id', auditLog('UPDATE', 'exit', null, (req, res) => res.data && res.data.documentNumber), async (req, res) => {
  try {
    const { documentNumber, date, recipient, material, quantity, unit, notes } = req.body;
    
    const existingExit = await WarehouseExit.findById(req.params.id);
    if (!existingExit) {
      return res.status(404).json({
        success: false,
        message: 'المستند غير موجود'
      });
    }

    // عكس الكمية القديمة للمخزون
    await reverseStockOnExit(existingExit.material, existingExit.quantity);

    // التحقق من وجود المادة الجديدة
    let materialName = existingExit.materialName;
    if (material && material !== existingExit.material.toString()) {
      const materialDoc = await Material.findById(material);
      if (!materialDoc) {
        // إعادة الكمية القديمة في حالة الفشل
        await updateStockOnExit(existingExit.material, existingExit.quantity);
        return res.status(404).json({
          success: false,
          message: 'المادة غير موجودة'
        });
      }
      materialName = materialDoc.name;
    }

    const recipientNames = {
      director_office: 'مكتب مدير',
      administrative: 'الإداري',
      technical: 'الفني',
      national_office: 'مكتب وطني'
    };

    // تحديث المخزون بالكمية الجديدة
    let stockUpdate;
    try {
      stockUpdate = await updateStockOnExit(
        material || existingExit.material,
        quantity ? parseFloat(quantity) : existingExit.quantity
      );
    } catch (error) {
      // إعادة الكمية القديمة في حالة الفشل
      await updateStockOnExit(existingExit.material, existingExit.quantity);
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    const updatedExit = await WarehouseExit.findByIdAndUpdate(
      req.params.id,
      {
        documentNumber,
        date: date ? new Date(date) : existingExit.date,
        recipient: recipient || existingExit.recipient,
        recipientName: recipient ? recipientNames[recipient] : existingExit.recipientName,
        material: material || existingExit.material,
        materialName,
        quantity: quantity ? parseFloat(quantity) : existingExit.quantity,
        unit: unit || existingExit.unit,
        notes: notes !== undefined ? notes : existingExit.notes
      },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: updatedExit,
      currentStock: stockUpdate.currentStock
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في تحديث المستند',
      error: error.message
    });
  }
});

// حذف إخراج (Admin فقط)
router.delete('/:id', authorize('admin'), auditLog('DELETE', 'exit', null, (req, res) => res.data && res.data.documentNumber), async (req, res) => {
  try {
    const exit = await WarehouseExit.findById(req.params.id);

    if (!exit) {
      return res.status(404).json({
        success: false,
        message: 'المستند غير موجود'
      });
    }

    // إعادة الكمية للمخزون
    await reverseStockOnExit(exit.material, exit.quantity);

    await exit.deleteOne();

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
