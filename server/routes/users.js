const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/auditLog');

const router = express.Router();

// جميع المسارات تحتاج مصادقة
router.use(protect);

// الحصول على جميع المستخدمين (Admin فقط)
router.get('/', authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في الحصول على المستخدمين',
      error: error.message
    });
  }
});

// إنشاء مستخدم جديد (Admin فقط)
router.post('/', authorize('admin'), [
  body('name').notEmpty().withMessage('الاسم مطلوب'),
  body('username').notEmpty().withMessage('اسم المستخدم مطلوب'),
  body('password').isLength({ min: 6 }).withMessage('كلمة المرور يجب أن تكون 6 أحرف على الأقل'),
  body('role').isIn(['admin', 'warehouse_keeper']).withMessage('الدور غير صالح')
], auditLog('CREATE', 'user', (req, res) => res.data && res.data._id), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { name, username, password, role, isActive } = req.body;

    // التحقق من عدم وجود المستخدم
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'اسم المستخدم موجود مسبقاً'
      });
    }

    const user = await User.create({
      name,
      username,
      password,
      role,
      isActive: isActive !== undefined ? isActive : true
    });

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في إنشاء المستخدم',
      error: error.message
    });
  }
});

// تحديث مستخدم (Admin فقط)
router.put('/:id', authorize('admin'), auditLog('UPDATE', 'user'), async (req, res) => {
  try {
    const { name, username, password, role, isActive } = req.body;
    const updateData = { name, username, role, isActive };

    // إذا كانت كلمة المرور موجودة، سيتم تشفيرها تلقائياً
    if (password) {
      updateData.password = password;
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في تحديث المستخدم',
      error: error.message
    });
  }
});

// حذف مستخدم (Admin فقط)
router.delete('/:id', authorize('admin'), auditLog('DELETE', 'user'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود'
      });
    }

    // منع حذف آخر admin
    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'لا يمكن حذف آخر مدير نظام'
        });
      }
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'تم حذف المستخدم بنجاح'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في حذف المستخدم',
      error: error.message
    });
  }
});

module.exports = router;
