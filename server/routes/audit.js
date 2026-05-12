const express = require('express');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// جميع سجلات التدقيق (Admin فقط)
router.get('/', authorize('admin'), async (req, res) => {
  try {
    const { 
      action, 
      entityType, 
      user, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 50 
    } = req.query;

    let query = {};

    if (action) query.action = action;
    if (entityType) query.entityType = entityType;
    if (user) query.user = user;

    if (startDate && endDate) {
      query.timestamp = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const logs = await AuditLog.find(query)
      .populate('user', 'name username')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AuditLog.countDocuments(query);

    // إحصائيات
    const stats = await AuditLog.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      count: logs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      stats,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على سجلات التدقيق',
      error: error.message
    });
  }
});

// سجل مستخدم معين
router.get('/user/:userId', authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const logs = await AuditLog.find({ user: req.params.userId })
      .populate('user', 'name username')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AuditLog.countDocuments({ user: req.params.userId });

    res.json({
      success: true,
      count: logs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على سجلات المستخدم',
      error: error.message
    });
  }
});

// سجل كيان معين
router.get('/entity/:entityType/:entityId', authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const logs = await AuditLog.find({
      entityType: req.params.entityType,
      entityId: req.params.entityId
    })
      .populate('user', 'name username')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AuditLog.countDocuments({
      entityType: req.params.entityType,
      entityId: req.params.entityId
    });

    res.json({
      success: true,
      count: logs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على سجلات الكيان',
      error: error.message
    });
  }
});

// إحصائيات التدقيق
router.get('/stats/overview', authorize('admin'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let matchStage = {};

    if (startDate && endDate) {
      matchStage.timestamp = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const totalActions = await AuditLog.countDocuments(matchStage);

    const actionsByType = await AuditLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const actionsByEntity = await AuditLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$entityType',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const mostActiveUsers = await AuditLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$user',
          userName: { $first: '$userName' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const dailyStats = await AuditLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$timestamp' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } },
      { $limit: 30 }
    ]);

    res.json({
      success: true,
      data: {
        totalActions,
        actionsByType,
        actionsByEntity,
        mostActiveUsers,
        dailyStats
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على إحصائيات التدقيق',
      error: error.message
    });
  }
});

module.exports = router;
