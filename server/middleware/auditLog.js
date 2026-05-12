const AuditLog = require('../models/AuditLog');

// Middleware لتسجيل العمليات
exports.auditLog = (action, entityType, getEntityId = null, getDocumentNumber = null) => {
  return async (req, res, next) => {
    // حفظ الأصلي
    const originalJson = res.json;
    
    // تخزين البيانات القديمة (للتحديث والحذف)
    let oldData = null;
    if ((action === 'UPDATE' || action === 'DELETE') && req.params.id) {
      try {
        const Model = require(`../models/${entityType === 'entry' ? 'WarehouseEntry' : entityType === 'exit' ? 'WarehouseExit' : 'User'}`);
        oldData = await Model.findById(req.params.id);
      } catch (error) {
        console.error('Error fetching old data for audit:', error);
      }
    }

    // تجاوز res.json لتسجيل الرد
    res.json = function(data) {
      // إعادة res.json لوظيفتها الأصلية
      res.json = originalJson;
      
      // تسجيل في Audit Log (بشكل غير متزامن)
      if (req.user) {
        const logData = {
          action,
          entityType,
          entityId: getEntityId ? getEntityId(req, data) : req.params.id || (data.data && data.data._id),
          documentNumber: getDocumentNumber ? getDocumentNumber(req, data) : null,
          user: req.user._id,
          userName: req.user.name,
          userRole: req.user.role,
          oldData: oldData ? oldData.toObject() : null,
          newData: action !== 'DELETE' ? (data.data || req.body) : null,
          description: `${action} ${entityType}`,
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']
        };

        AuditLog.create(logData).catch(err => {
          console.error('Audit log error:', err);
        });
      }

      return res.json(data);
    };

    next();
  };
};

// دالة مباشرة لتسجيل العمليات
exports.logAction = async (data) => {
  try {
    await AuditLog.create(data);
  } catch (error) {
    console.error('Audit log error:', error);
  }
};
