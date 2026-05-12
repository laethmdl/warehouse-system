'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle,
  Clock,
  Search,
  PackageOpen,
  Trash2,
  AlertCircle,
  HelpCircle
} from 'lucide-react';

const damageTypes = [
  {
    value: 'damaged',
    label: 'تالف',
    color: 'bg-red-100 text-red-800',
    icon: AlertTriangle,
    description: 'مواد تالفة بسبب الاستخدام الخاطئ، الحوادث، أو العوامل البيئية',
    examples: [
      'أجهزة إلكترونية معطلة',
      'أثاث متصدع أو مكسور',
      'أدوات تالفة بسبب الاستخدام',
      'مواد بناء متضررة',
      'عبوات ممزقة أو تالفة'
    ],
    actions: [
      'تصوير المادة التالفة',
      'تسجيل تاريخ التلف',
      'تحديد سبب التلف بدقة',
      'إبلاغ المسؤول المباشر'
    ]
  },
  {
    value: 'expired',
    label: 'منتهي الصلاحية',
    color: 'bg-orange-100 text-orange-800',
    icon: Clock,
    description: 'مواد انتهت صلاحيتها أو تاريخ استخدامها',
    examples: [
      'أطعمة منتهية الصلاحية',
      'أدوية منتهية تاريخ الصلاحية',
      'مواد كيميائية منتهية',
      'بطاريات منتهية',
      'مستلزمات طبية منتهية',
      'زيوت تشحيم منتهية'
    ],
    actions: [
      'فحص تاريخ انتهاء الصلاحية',
      'التخلص الآمن من المواد المنتهية',
      'إبلاغ الجهة المختصة',
      'تسجيل في سجل المواد المنتهية'
    ]
  },
  {
    value: 'lost',
    label: 'مفقود',
    color: 'bg-amber-100 text-amber-800',
    icon: Search,
    description: 'مواد لا يمكن العثور عليها أو مفقودة من المخزن',
    examples: [
      'أدوات صغيرة مفقودة',
      'مفاتيح أو بطاقات مفقودة',
      'مواد غير مسجلة في السجلات',
      'أجهزة محمولة مفقودة',
      'مستلزمات مكتبية غير موجودة',
      'قطع غيار مفقودة'
    ],
    actions: [
      'البحث الشامل في المخزن',
      'مراجعة سجلات الحركة',
      'إبلاغ الأمن والجهات المختصة',
      'تحديد آخر مكان وجود للمادة'
    ]
  },
  {
    value: 'defective',
    label: 'معيب',
    color: 'bg-purple-100 text-purple-800',
    icon: AlertCircle,
    description: 'مواد بها عيوب تصنيعية أو لا تعمل بشكل صحيح',
    examples: [
      'أجهزة إلكترونية لا تعمل',
      'منتجات بها عيوب تصنيع',
      'أدوات لا تعمل بشكل صحيح',
      'مواد لا تفي بالمواصفات',
      'ملابس معيبة',
      'أثاث به عيوب تصنيع'
    ],
    actions: [
      'الفحص الفني للمادة',
      'الرجوع للمورد',
      'تسجيل العيوب بدقة',
      'طلب استبدال أو إصلاح'
    ]
  }
];

const workflowSteps = [
  {
    step: 1,
    title: 'الاكتشاف والإبلاغ',
    description: 'اكتشاف المادة التالفة والإبلاغ الفوري',
    icon: AlertTriangle
  },
  {
    step: 2,
    title: 'التقييم والتصنيف',
    description: 'تقييم حالة المادة وتصنيف نوع التلف',
    icon: HelpCircle
  },
  {
    step: 3,
    title: 'الموافقة',
    description: 'الحصول على موافقة من المسؤول المختص',
    icon: PackageOpen
  },
  {
    step: 4,
    title: 'التسوية',
    description: 'التخلص الآمن أو استرداد قيمة المادة',
    icon: Trash2
  }
];

export default function DamageTypesGuide() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">دليل أنواع التلف</h1>
        <p className="text-slate-500">شرح مفصل لأنواع التلف وكيفية التعامل مع كل نوع</p>
      </div>

      {/* Workflow */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackageOpen className="h-5 w-5" />
            سير عمل التعامل مع المواد التالفة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {workflowSteps.map((step) => (
              <div key={step.step} className="text-center">
                <div className="flex flex-col items-center space-y-2">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <step.icon className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{step.title}</h3>
                    <p className="text-sm text-slate-600 mt-1">{step.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Damage Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {damageTypes.map((type) => (
          <Card key={type.value}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <type.icon className="h-5 w-5" />
                <Badge className={type.color}>
                  {type.label}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold text-slate-900 mb-2">الوصف</h4>
                <p className="text-slate-700">{type.description}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-900 mb-2">أمثلة</h4>
                <ul className="space-y-1">
                  {type.examples.map((example, index) => (
                    <li key={index} className="flex items-center gap-2 text-slate-700">
                      <span className="w-2 h-2 bg-slate-400 rounded-full"></span>
                      {example}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-slate-900 mb-2">الإجراءات المطلوبة</h4>
                <ul className="space-y-1">
                  {type.actions.map((action, index) => (
                    <li key={index} className="flex items-center gap-2 text-slate-700">
                      <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                      {action}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Important Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            ملاحظات هامة
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <h4 className="font-semibold text-amber-800 mb-2">نقاط هامة يجب تذكرها:</h4>
            <ul className="space-y-2 text-amber-700">
              <li className="flex items-start gap-2">
                <span className="text-amber-600 mt-1">•</span>
                <span>التوثيق الفوري والتقارير الدقيقة ضروريان للمساءلة القانونية</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-600 mt-1">•</span>
                <span>الحفاظ على سجلات كاملة لجميع المواد التالفة</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-600 mt-1">•</span>
                <span>اتباع الإجراءات المنظمة لكل نوع من أنواع التلف</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-600 mt-1">•</span>
                <span>التخلص الآمن من المواد الخطرة (مثل المواد الكيميائية)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-600 mt-1">•</span>
                <span>مراجعة دورية للمخزن للكشف المبكر عن المشاكل</span>
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
