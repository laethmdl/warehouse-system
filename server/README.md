# Backend API - نظام إدارة المخازن

## نظرة عامة

Backend API متكامل لنظام إدارة المخازن مع MongoDB.

## المتطلبات

- Node.js 18+
- MongoDB 5.0+

## التثبيت

```bash
cd server
npm install
```

## الإعداد

1. أنشئ ملف `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/warehouse_db
JWT_SECRET=your_secret_key_here
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

2. تأكد من تشغيل MongoDB

## التشغيل

```bash
# وضع التطوير
npm run dev

# وضع الإنتاج
npm start
```

الخادم يعمل على: http://localhost:5000

## API Endpoints

### المصادقة
- `POST /api/auth/login` - تسجيل الدخول
- `GET /api/auth/me` - الحصول على المستخدم الحالي
- `POST /api/auth/logout` - تسجيل الخروج

### المستخدمين
- `GET /api/users` - جميع المستخدمين (Admin)
- `POST /api/users` - إنشاء مستخدم (Admin)
- `PUT /api/users/:id` - تحديث مستخدم (Admin)
- `DELETE /api/users/:id` - حذف مستخدم (Admin)

### المواد
- `GET /api/materials` - جميع المواد
- `GET /api/materials/:id` - مادة واحدة مع المخزون
- `POST /api/materials` - إنشاء مادة
- `PUT /api/materials/:id` - تحديث مادة
- `DELETE /api/materials/:id` - حذف مادة (Admin)

### الإدخال المخزني
- `GET /api/entries` - جميع الإدخالات
- `GET /api/entries/:id` - إدخال واحد
- `POST /api/entries` - إنشاء إدخال (يحدث المخزون تلقائياً)
- `PUT /api/entries/:id` - تحديث إدخال
- `DELETE /api/entries/:id` - حذف إدخال (Admin)

### الإخراج المخزني
- `GET /api/exits` - جميع الإخراجات
- `GET /api/exits/:id` - إخراج واحد
- `POST /api/exits` - إنشاء إخراج (يتحقق من المخزون)
- `PUT /api/exits/:id` - تحديث إخراج
- `DELETE /api/exits/:id` - حذف إخراج (Admin)

### المخزون
- `GET /api/stock` - حالة المخزون
- `GET /api/stock/material/:materialId` - تفاصيل مخزون مادة
- `GET /api/stock/stats/overview` - إحصائيات المخزون
- `GET /api/stock/balance` - ميزان المراجعة

### الجرد
- `GET /api/inventory` - عمليات الجرد
- `POST /api/inventory` - بدء جرد جديد
- `PUT /api/inventory/:id/items` - تحديث بيانات الجرد
- `PUT /api/inventory/:id/complete` - إكمال الجرد
- `PUT /api/inventory/:id/review` - مراجعة الجرد (Admin)
- `PUT /api/inventory/:id/cancel` - إلغاء الجرد (Admin)

### التنبيهات
- `GET /api/alerts` - جميع التنبيهات
- `GET /api/alerts/stats` - إحصائيات التنبيهات
- `PUT /api/alerts/:id/read` - تحديد كمقروء
- `PUT /api/alerts/read-all` - تحديد الكل كمقروء
- `PUT /api/alerts/:id/action` - إضافة إجراء

### التدقيق
- `GET /api/audit` - سجلات التدقيق (Admin)
- `GET /api/audit/user/:userId` - سجل مستخدم (Admin)
- `GET /api/audit/entity/:type/:id` - سجل كيان (Admin)
- `GET /api/audit/stats/overview` - إحصائيات (Admin)

## المميزات

### الأمان
- JWT Authentication
- Password Hashing (bcrypt)
- Rate Limiting
- Helmet Security Headers
- CORS Protection

### المخزون
- تحديث تلقائي عند الإدخال/الإخراج
- التحقق من توفر الكمية
- تنبيهات منخفض المخزون
- ميزان المراجعة

### التدقيق
- تسجيل جميع العمليات
- تتبع التعديلات والحذف
- البيانات القديمة والجديدة
- IP و User Agent

### التنبيهات
- نفاد المخزون
- الحد الأدنى
- حالات نقدية

## بيانات الدخول الافتراضية

| المستخدم | اسم المستخدم | كلمة المرور | الدور |
|---------|-------------|-------------|-------|
| مدير النظام | admin | admin123 | Admin |
| أمين المخزن | keeper | keeper123 | Warehouse Keeper |

## هيكل المشروع

```
server/
├── models/          # نماذج MongoDB
├── routes/          # API Routes
├── middleware/      # Middleware (Auth, Audit)
├── server.js        # نقطة الدخول
├── package.json
└── .env.example
```

## دعم Docker (اختياري)

```bash
docker-compose up -d
```

يتضمن:
- MongoDB
- Backend API

## المساهمة

النظام مفتوح المصدر ويمكن تطويره حسب الحاجة.
