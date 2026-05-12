/**
 * Unified Print Utility
 * Ensures proper printing of tables and reports across all pages
 */

export interface PrintTableOptions {
  title: string;
  headers: string[];
  rows: (string | number)[][];
  subtitle?: string;
  date?: string;
  orientation?: 'portrait' | 'landscape';
}

/**
 * Create a professional print window with complete table data
 */
export function printTable(options: PrintTableOptions): void {
  const { title, headers, rows, subtitle, date, orientation = 'landscape' } = options;
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups for printing');
    return;
  }

  const printDate = date || new Date().toLocaleDateString('ar-SA');
  
  const printContent = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <style>
        @page {
          size: A4 ${orientation};
          margin: 15mm;
        }
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          font-size: 12pt;
          line-height: 1.6;
          color: #333;
          background: white;
          padding: 20px;
        }
        
        .header {
          text-align: center;
          margin-bottom: 20px;
          padding-bottom: 15px;
          border-bottom: 3px double #1e40af;
        }
        
        .header h1 {
          font-size: 18pt;
          color: #1e40af;
          margin-bottom: 5px;
        }
        
        .header .subtitle {
          font-size: 12pt;
          color: #666;
          margin-bottom: 5px;
        }
        
        .header .date {
          font-size: 10pt;
          color: #888;
        }
        
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 20px;
          font-size: 10pt;
        }
        
        thead {
          display: table-header-group;
        }
        
        th {
          background-color: #1e40af;
          color: white;
          font-weight: bold;
          padding: 10px 8px;
          text-align: right;
          border: 1px solid #1e40af;
        }
        
        td {
          padding: 8px;
          border: 1px solid #ddd;
          text-align: right;
          vertical-align: middle;
        }
        
        tbody tr:nth-child(even) {
          background-color: #f8fafc;
        }
        
        tbody tr:hover {
          background-color: #f1f5f9;
        }
        
        .footer {
          margin-top: 30px;
          text-align: center;
          font-size: 9pt;
          color: #666;
          border-top: 1px solid #ddd;
          padding-top: 15px;
        }
        
        @media print {
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          
          thead {
            display: table-header-group;
          }
          
          tr {
            page-break-inside: avoid;
          }
          
          .header {
            page-break-after: avoid;
          }
          
          .footer {
            page-break-before: avoid;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${title}</h1>
        ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
        <div class="date">تاريخ التقرير: ${printDate}</div>
      </div>
      
      <table>
        <thead>
          <tr>
            ${headers.map(h => `<th>${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map(row => `
            <tr>
              ${row.map(cell => `<td>${cell}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <div class="footer">
        <p>نظام المخازن - تم إنشاء هذا التقرير بواسطة النظام</p>
      </div>
      
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 200);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(printContent);
  printWindow.document.close();
}

/**
 * Print entries data
 */
export function printEntries(entries: Array<Record<string, any>>): void {
  const headers = ['رقم المستند', 'التاريخ', 'الجهة المجهزة', 'المادة', 'الكمية', 'الوحدة', 'الملاحظات'];
  
  const rows = entries.map(entry => [
    entry.documentNumber,
    entry.date,
    entry.supplierName || entry.supplier,
    entry.materialName,
    entry.quantity,
    entry.unit,
    entry.notes || ''
  ]);

  printTable({
    title: 'تقرير الإدخالات المخزنية',
    subtitle: `عدد المستندات: ${entries.length}`,
    headers,
    rows,
    orientation: 'landscape'
  });
}

/**
 * Print inventory data
 */
export function printInventory(inventoryData: Array<Record<string, any>>): void {
  const headers = ['المادة', 'الوحدة', 'الرصيد النظامي', 'الرصيد الفعلي', 'الفرق', 'الحالة'];
  
  const rows = inventoryData.map(item => [
    item.materialName,
    item.unit,
    item.systemQuantity,
    item.actualQuantity,
    item.difference,
    item.status === 'balanced' ? 'متزن' : item.status === 'surplus' ? 'زيادة' : 'عجز'
  ]);

  printTable({
    title: 'تقرير جرد المخزن',
    subtitle: `عدد المواد: ${inventoryData.length}`,
    headers,
    rows,
    orientation: 'landscape'
  });
}

/**
 * Print users data
 */
export function printUsers(users: Array<Record<string, any>>): void {
  const headers = ['اسم المستخدم', 'البريد الإلكتروني', 'الاسم الكامل', 'الدور', 'القسم', 'الحالة', 'تاريخ الإنشاء'];
  
  const rows = users.map(user => [
    user.username,
    user.email,
    user.fullName,
    user.role,
    user.department || '',
    user.status === 'active' ? 'نشط' : user.status === 'inactive' ? 'غير نشط' : 'موقوف',
    new Date(user.createdAt).toLocaleDateString('ar-SA')
  ]);

  printTable({
    title: 'تقرير المستخدمين',
    subtitle: `عدد المستخدمين: ${users.length}`,
    headers,
    rows,
    orientation: 'landscape'
  });
}

/**
 * Print movements data
 */
export function printMovements(movements: Array<Record<string, any>>): void {
  const headers = ['التاريخ', 'رقم المستند', 'نوع الحركة', 'المادة', 'الكمية', 'الوحدة', 'الجهة'];
  
  const rows = movements.map(m => [
    m.date,
    m.documentNumber,
    m.type === 'entry' ? 'إدخال' : 'إخراج',
    m.materialName,
    m.quantity,
    m.unit,
    m.party
  ]);

  printTable({
    title: 'سجل الحركات المخزنية',
    subtitle: `عدد الحركات: ${movements.length}`,
    headers,
    rows,
    orientation: 'landscape'
  });
}

/**
 * Print exits data
 */
export function printExits(exits: Array<Record<string, any>>): void {
  const headers = ['رقم المستند', 'التاريخ', 'الجهة المستفيدة', 'المادة', 'الكمية', 'الوحدة', 'الملاحظات'];
  
  const rows = exits.map(exit => [
    exit.documentNumber,
    new Date(exit.date).toLocaleDateString('ar-SA'),
    exit.recipient,
    exit.materialName,
    exit.quantity,
    exit.unit,
    exit.notes || ''
  ]);

  printTable({
    title: 'تقرير إخراجات المخزن',
    subtitle: `عدد الإخراجات: ${exits.length}`,
    headers,
    rows,
    orientation: 'landscape'
  });
}

/**
 * Print a single barcode label
 */
export function printBarcodeLabel(barcodeItem: Record<string, any>, sizeMultiplier: number = 4): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups for printing');
    return;
  }

  const printContent = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <title>طباعة الباركود</title>
      <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
      <style>
        @page {
          size: 50mm 25mm;
          margin: 0;
        }
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: Arial, sans-serif;
          font-size: 8pt;
          width: 50mm;
          height: 25mm;
          padding: 2mm;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }
        
        .barcode-container {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2mm;
        }
        
        .material-name {
          font-size: 7pt;
          font-weight: bold;
          color: #000;
          margin-bottom: 1mm;
        }
        
        .quantity {
          font-size: 6pt;
          color: #333;
          margin-bottom: 1mm;
        }
        
        .barcode {
          margin: 2mm 0;
        }
        
        .barcode img {
          max-width: 80mm;
          height: auto;
        }
        
        .barcode-text {
          font-size: 7pt;
          font-family: monospace;
          letter-spacing: 1px;
        }
        
        .qr-code {
          font-size: 8pt;
          margin-top: 1mm;
        }
        
        .date {
          font-size: 6pt;
          color: #666;
          margin-top: auto;
        }
        
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      </style>
    </head>
    <body>
      <div class="barcode-container">
        <div class="material-name">${barcodeItem.materialName}</div>
        <div class="barcode">
          <svg id="barcode"></svg>
        </div>
        <div class="barcode-text">${barcodeItem.barcode}</div>
        <div class="qr-code">QR: ${barcodeItem.qrCode}</div>
      </div>
      <script>
        JsBarcode("#barcode", "${barcodeItem.barcode}", {
          format: "CODE39",
          width: ${0.1 * sizeMultiplier},
          height: ${1.5 * sizeMultiplier},
          displayValue: true,
          fontSize: ${0.5 * sizeMultiplier},
          margin: 0
        });
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(printContent);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 250);
}
