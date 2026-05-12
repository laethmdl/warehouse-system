const jwt = require('jsonwebtoken');
const User = require('../models/User');

// التحقق من التوكن
exports.protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'غير مصرح بالوصول. يرجى تسجيل الدخول'
      });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);

      if (!req.user || !req.user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'المستخدم غير نشط أو محذوف'
        });
      }

      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'توكن غير صالح'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'خطأ في المصادقة',
      error: error.message
    });
  }
};

// التحقق من الصلاحيات
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'ليس لديك صلاحية لهذا الإجراء'
      });
    }
    next();
  };
};
