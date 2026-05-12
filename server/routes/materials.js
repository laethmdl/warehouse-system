const express = require('express');
const { body, validationResult } = require('express-validator');
const Material = require('../models/Material');
const Stock = require('../models/Stock');
const { protect, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/auditLog');

const router = express.Router();

router.use(protect);

// الحصول على جميع المواد
router.get('/', async (req, res) => {
  try {
    const { search, active, lowStock } = req.query;
    let query = {};

    if (search) {
      query.$text = { $search: search };
    }

    if (active !== undefined) {
      query.isActive = active === 'true';
    }

    const materials = await Material.find(query).sort({ name: 1 });

    // إذا كان طلب lowStock، نضيف معلومات المخزون
    if (lowStock === 'true') {
      const materialsWithStock = await Promise.all(
        materials.map(async (material) => {
          const stock = await Stock.findOne({ material: material._id });
          const currentStock = stock ? stock.currentStock : 0;
          const isLow = currentStock <= material.minStock;
          
          return {
            ...material.toObject(),
            currentStock,
            isLowStock: isLow
          };
        })
      );
      
      // تصفية المواد منخفضة المخزون فقط
      const lowStockMaterials = materialsWithStock.filter(m => m.isLowStock);
      
      return res.json({
        success: true,
        count: lowStockMaterials.length,
        data: lowStockMaterials
      });
    }

    res.json({
      success: true,
      count: materials.length,
      data: materials
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على المواد',
      error: error.message
    });
  }
});

// الحصول على مادة واحدة مع مخزونها
router.get('/:id', async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    
    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'المادة غير موجودة'
      });
    }

    const stock = await Stock.findOne({ material: material._id });

    res.json({
      success: true,
      data: {
        ...material.toObject(),
        currentStock: stock ? stock.currentStock : 0,
        totalIn: stock ? stock.totalIn : 0,
        totalOut: stock ? stock.totalOut : 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على المادة',
      error: error.message
    });
  }
});

// إنشاء مادة جديدة
router.post('/', [
  body('name').notEmpty().withMessage('اسم المادة مطلوب'),
  body('unit').notEmpty().withMessage('الوحدة مطلوبة')
], auditLog('CREATE', 'material', (req, res) => res.data && res.data._id), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { name, unit, code, barcode, minStock, description } = req.body;

    // التحقق من عدم وجود المادة
    const existingMaterial = await Material.findOne({ 
      $or: [
        { name: name.trim() },
        code ? { code: code.trim() } : null,
        barcode ? { barcode: barcode.trim() } : null
      ].filter(Boolean)
    });

    if (existingMaterial) {
      return res.status(400).json({
        success: false,
        message: 'المادة موجودة مسبقاً (اسم أو كود أو باركود مكرر)'
      });
    }

    const material = await Material.create({
      name,
      unit,
      code,
      barcode,
      minStock: minStock || 0,
      description
    });

    // إنشاء سجل مخزون للمادة
    await Stock.create({
      material: material._id,
      currentStock: 0,
      totalIn: 0,
      totalOut: 0
    });

    res.status(201).json({
      success: true,
      data: material
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في إنشاء المادة',
      error: error.message
    });
  }
});

// تحديث مادة
router.put('/:id', auditLog('UPDATE', 'material'), async (req, res) => {
  try {
    const { name, unit, code, barcode, minStock, description, isActive } = req.body;

    const material = await Material.findByIdAndUpdate(
      req.params.id,
      { name, unit, code, barcode, minStock, description, isActive },
      { new: true, runValidators: true }
    );

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'المادة غير موجودة'
      });
    }

    res.json({
      success: true,
      data: material
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في تحديث المادة',
      error: error.message
    });
  }
});

// حذف مادة (Admin فقط)
router.delete('/:id', authorize('admin'), auditLog('DELETE', 'material'), async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'المادة غير موجودة'
      });
    }

    // التحقق من عدم وجود حركات على المادة
    const WarehouseEntry = require('../models/WarehouseEntry');
    const WarehouseExit = require('../models/WarehouseExit');
    
    const entriesCount = await WarehouseEntry.countDocuments({ material: material._id });
    const exitsCount = await WarehouseExit.countDocuments({ material: material._id });

    if (entriesCount > 0 || exitsCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'لا يمكن حذف المادة لوجود حركات مسجلة عليها'
      });
    }

    await material.deleteOne();
    await Stock.deleteOne({ material: material._id });

    res.json({
      success: true,
      message: 'تم حذف المادة بنجاح'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في حذف المادة',
      error: error.message
    });
  }
});

module.exports = router;
