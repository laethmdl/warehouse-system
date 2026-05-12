const express = require('express');
const Alert = require('../models/Alert');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// الحصول على جميع التنبيهات
router.get('/', async (req, res) => {
  try {
    const { isRead, type, severity, page = 1, limit = 20 } = req.query;
    let query = {};

    if (isRead !== undefined) {
      query.isRead = isRead === 'true';
    }

    if (type) {
      query.type = type;
    }

    if (severity) {
      query.severity = severity;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const alerts = await Alert.find(query)
      .populate('material', 'name unit')
      .populate('readBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Alert.countDocuments(query);
    const unreadCount = await Alert.countDocuments({ isRead: false });

    res.json({
      success: true,
      count: alerts.length,
      total,
      unreadCount,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على التنبيهات',
      error: error.message
    });
  }
});

// الحصول على إحصائيات التنبيهات
router.get('/stats', async (req, res) => {
  try {
    const stats = await Alert.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          unread: {
            $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] }
          },
          critical: {
            $sum: { $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0] }
          },
          high: {
            $sum: { $cond: [{ $eq: ['$severity', 'high'] }, 1, 0] }
          }
        }
      }
    ]);

    const byType = await Alert.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        general: stats[0] || { total: 0, unread: 0, critical: 0, high: 0 },
        byType
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على إحصائيات التنبيهات',
      error: error.message
    });
  }
});

// تحديد التنبيه كمقروء
router.put('/:id/read', async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        isRead: true,
        readBy: req.user._id,
        readAt: new Date()
      },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'التنبيه غير موجود'
      });
    }

    res.json({
      success: true,
      data: alert
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في تحديث التنبيه',
      error: error.message
    });
  }
});

// تحديد جميع التنبيهات كمقروءة
router.put('/read-all', async (req, res) => {
  try {
    await Alert.updateMany(
      { isRead: false },
      {
        isRead: true,
        readBy: req.user._id,
        readAt: new Date()
      }
    );

    res.json({
      success: true,
      message: 'تم تحديد جميع التنبيهات كمقروءة'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في تحديث التنبيهات',
      error: error.message
    });
  }
});

// إضافة إجراء على التنبيه
router.put('/:id/action', async (req, res) => {
  try {
    const { actionTaken } = req.body;

    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { actionTaken },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'التنبيه غير موجود'
      });
    }

    res.json({
      success: true,
      data: alert
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في تحديث التنبيه',
      error: error.message
    });
  }
});

// حذف تنبيه (Admin فقط)
router.delete('/:id', authorize('admin'), async (req, res) => {
  try {
    const alert = await Alert.findByIdAndDelete(req.params.id);

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'التنبيه غير موجود'
      });
    }

    res.json({
      success: true,
      message: 'تم حذف التنبيه بنجاح'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في حذف التنبيه',
      error: error.message
    });
  }
});

module.exports = router;
