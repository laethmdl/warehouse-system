const express = require('express');
const Inventory = require('../models/Inventory');
const Stock = require('../models/Stock');
const Material = require('../models/Material');
const { protect, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/auditLog');

const router = express.Router();

router.use(protect);

// الحصول على جميع عمليات الجرد
router.get('/', async (req, res) => {
  try {
    const { status, type, page = 1, limit = 20 } = req.query;
    let query = {};

    if (status) query.status = status;
    if (type) query.type = type;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const inventories = await Inventory.find(query)
      .populate('conductedBy', 'name')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Inventory.countDocuments(query);

    res.json({
      success: true,
      count: inventories.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: inventories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على عمليات الجرد',
      error: error.message
    });
  }
});

// الحصول على عملية جرد واحدة
router.get('/:id', async (req, res) => {
  try {
    const inventory = await Inventory.findById(req.params.id)
      .populate('conductedBy', 'name')
      .populate('reviewedBy', 'name')
      .populate('items.material', 'name unit code');

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'عملية الجرد غير موجودة'
      });
    }

    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على عملية الجرد',
      error: error.message
    });
  }
});

// بدء عملية جرد جديدة
router.post('/', auditLog('CREATE', 'inventory'), async (req, res) => {
  try {
    const { inventoryNumber, type = 'full', notes } = req.body;

    // التحقق من عدم تكرار رقم الجرد
    const existing = await Inventory.findOne({ inventoryNumber });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'رقم الجرد موجود مسبقاً'
      });
    }

    // الحصول على جميع المواد النشطة
    const materials = await Material.find({ isActive: true });

    // إنشاء عناصر الجرد
    const items = await Promise.all(
      materials.map(async (material) => {
        const stock = await Stock.findOne({ material: material._id });
        return {
          material: material._id,
          materialName: material.name,
          systemStock: stock ? stock.currentStock : 0,
          physicalStock: 0, // سيتم ملؤها لاحقاً
          difference: 0,
          notes: ''
        };
      })
    );

    const inventory = await Inventory.create({
      inventoryNumber,
      type,
      items,
      totalItems: items.length,
      conductedBy: req.user._id,
      conductedByName: req.user.name,
      notes
    });

    res.status(201).json({
      success: true,
      data: inventory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في إنشاء عملية الجرد',
      error: error.message
    });
  }
});

// تحديث بيانات الجرد (إضافة العدد الفعلي)
router.put('/:id/items', async (req, res) => {
  try {
    const { items } = req.body;

    const inventory = await Inventory.findById(req.params.id);
    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'عملية الجرد غير موجودة'
      });
    }

    if (inventory.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'لا يمكن تعديل عملية جرد مكتملة'
      });
    }

    // تحديث العناصر
    items.forEach(updatedItem => {
      const item = inventory.items.find(i => i.material.toString() === updatedItem.materialId);
      if (item) {
        item.physicalStock = updatedItem.physicalStock;
        item.difference = item.physicalStock - item.systemStock;
        item.notes = updatedItem.notes || '';
      }
    });

    // حساب الإجماليات
    inventory.totalDifferences = inventory.items.reduce((sum, item) => 
      sum + Math.abs(item.difference), 0
    );

    await inventory.save();

    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في تحديث بيانات الجرد',
      error: error.message
    });
  }
});

// إكمال عملية الجرد
router.put('/:id/complete', auditLog('UPDATE', 'inventory'), async (req, res) => {
  try {
    const { adjustments } = req.body; // تعديلات المخزون إذا لزم الأمر

    const inventory = await Inventory.findById(req.params.id);
    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'عملية الجرد غير موجودة'
      });
    }

    // تطبيق التعديلات على المخزون
    if (adjustments && adjustments.length > 0) {
      for (const adj of adjustments) {
        const stock = await Stock.findOne({ material: adj.materialId });
        if (stock) {
          stock.currentStock = adj.newStock;
          stock.difference += adj.difference;
          await stock.save();
        }
      }
    }

    // تحديث تواريخ الجرد
    for (const item of inventory.items) {
      const stock = await Stock.findOne({ material: item.material });
      if (stock) {
        stock.lastInventoryDate = new Date();
        await stock.save();
      }
    }

    inventory.status = 'completed';
    inventory.completedAt = new Date();
    await inventory.save();

    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في إكمال عملية الجرد',
      error: error.message
    });
  }
});

// مراجعة عملية الجرد (Admin فقط)
router.put('/:id/review', authorize('admin'), async (req, res) => {
  try {
    const inventory = await Inventory.findByIdAndUpdate(
      req.params.id,
      {
        reviewedBy: req.user._id,
        reviewedByName: req.user.name
      },
      { new: true }
    );

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'عملية الجرد غير موجودة'
      });
    }

    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في مراجعة عملية الجرد',
      error: error.message
    });
  }
});

// إلغاء عملية الجرد (Admin فقط)
router.put('/:id/cancel', authorize('admin'), auditLog('UPDATE', 'inventory'), async (req, res) => {
  try {
    const inventory = await Inventory.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'عملية الجرد غير موجودة'
      });
    }

    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في إلغاء عملية الجرد',
      error: error.message
    });
  }
});

module.exports = router;
