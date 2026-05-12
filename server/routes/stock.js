const express = require('express');
const Stock = require('../models/Stock');
const Material = require('../models/Material');
const WarehouseEntry = require('../models/WarehouseEntry');
const WarehouseExit = require('../models/WarehouseExit');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// الحصول على حالة المخزون لجميع المواد
router.get('/', async (req, res) => {
  try {
    const { lowStock, material } = req.query;
    let query = {};

    if (material) {
      query.material = material;
    }

    const stock = await Stock.find(query)
      .populate('material', 'name unit code minStock')
      .sort({ currentStock: 1 });

    // إضافة معلومات إضافية
    const stockWithDetails = await Promise.all(
      stock.map(async (s) => {
        const material = s.material;
        const isLowStock = s.currentStock <= (material.minStock || 0);
        
        return {
          ...s.toObject(),
          isLowStock,
          status: s.currentStock === 0 ? 'out_of_stock' : 
                  isLowStock ? 'low_stock' : 
                  s.currentStock > (material.minStock * 3) ? 'in_stock' : 'moderate'
        };
      })
    );

    // تصفية المواد منخفضة المخزون
    const filteredStock = lowStock === 'true' 
      ? stockWithDetails.filter(s => s.isLowStock)
      : stockWithDetails;

    res.json({
      success: true,
      count: filteredStock.length,
      data: filteredStock
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على المخزون',
      error: error.message
    });
  }
});

// الحصول على تفاصيل مخزون مادة معينة
router.get('/material/:materialId', async (req, res) => {
  try {
    const stock = await Stock.findOne({ material: req.params.materialId })
      .populate('material', 'name unit code minStock barcode');

    if (!stock) {
      return res.status(404).json({
        success: false,
        message: 'لا يوجد مخزون لهذه المادة'
      });
    }

    // الحصول على آخر 10 حركات
    const entries = await WarehouseEntry.find({ material: req.params.materialId })
      .sort({ date: -1 })
      .limit(5)
      .select('documentNumber date quantity createdAt');

    const exits = await WarehouseExit.find({ material: req.params.materialId })
      .sort({ date: -1 })
      .limit(5)
      .select('documentNumber date quantity createdAt');

    res.json({
      success: true,
      data: {
        stock,
        recentMovements: {
          entries,
          exits
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على تفاصيل المخزون',
      error: error.message
    });
  }
});

// إحصائيات المخزون
router.get('/stats/overview', async (req, res) => {
  try {
    const totalMaterials = await Material.countDocuments({ isActive: true });
    const totalStock = await Stock.aggregate([
      { $group: { _id: null, total: { $sum: '$currentStock' } } }
    ]);

    const lowStockCount = await Stock.countDocuments({
      $expr: { $lte: ['$currentStock', { $ifNull: ['$material.minStock', 0] }] }
    });

    const outOfStockCount = await Stock.countDocuments({ currentStock: 0 });

    const totalEntries = await WarehouseEntry.countDocuments();
    const totalExits = await WarehouseExit.countDocuments();

    // أكثر 5 مواد حركة
    const topMovingMaterials = await Stock.find()
      .populate('material', 'name unit')
      .sort({ totalOut: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        totalMaterials,
        totalStock: totalStock[0]?.total || 0,
        lowStockCount,
        outOfStockCount,
        totalEntries,
        totalExits,
        topMovingMaterials
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على إحصائيات المخزون',
      error: error.message
    });
  }
});

// ميزان المراجعة (رصيد المواد)
router.get('/balance', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const matchStage = {};
    if (startDate && endDate) {
      matchStage.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const materials = await Material.find({ isActive: true });
    
    const balanceData = await Promise.all(
      materials.map(async (material) => {
        const entries = await WarehouseEntry.aggregate([
          { $match: { ...matchStage, material: material._id } },
          { $group: { _id: null, total: { $sum: '$quantity' } } }
        ]);

        const exits = await WarehouseExit.aggregate([
          { $match: { ...matchStage, material: material._id } },
          { $group: { _id: null, total: { $sum: '$quantity' } } }
        ]);

        const totalIn = entries[0]?.total || 0;
        const totalOut = exits[0]?.total || 0;

        return {
          material: material.toObject(),
          totalIn,
          totalOut,
          balance: totalIn - totalOut
        };
      })
    );

    res.json({
      success: true,
      count: balanceData.length,
      data: balanceData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على ميزان المراجعة',
      error: error.message
    });
  }
});

module.exports = router;
