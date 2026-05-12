/**
 * Unified CSV Export Utility
 * Ensures proper UTF-8 encoding and Excel compatibility
 */

export interface CSVExportOptions {
  filename: string;
  headers: string[];
  data: (string | number)[][];
  delimiter?: ',' | ';';
}

/**
 * Convert data to CSV with proper encoding and field escaping
 */
export function exportToCSV(options: CSVExportOptions): void {
  const { filename, headers, data, delimiter = ',' } = options;

  // Convert to CSV with proper escaping
  const csvContent = data.map(row => 
    row.map(fieldValue => {
      let field = String(fieldValue || '');
      // Escape quotes by doubling them
      field = field.replace(/"/g, '""');
      
      // Always wrap in quotes to handle commas within data
      field = `"${field}"`;
      
      return field;
    }).join(delimiter)
  ).join('\n');

  // Add UTF-8 BOM for Excel compatibility
  const BOM = '\uFEFF';
  const csv = BOM + headers.join(delimiter) + '\n' + csvContent;

  // Create blob with proper MIME type
  const blob = new Blob([csv], { 
    type: `text/csv;charset=utf-8;header=present${delimiter === ';' ? ';charset=utf-8' : ''}` 
  });
  
  // Create download link
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  // Trigger download
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export entries data to CSV
 */
export function exportEntriesToCSV(entries: any[], filename?: string): void {
  const headers = ['رقم المستند', 'التاريخ', 'الجهة المجهزة', 'المادة', 'الكمية', 'الوحدة', 'الملاحظات'];
  
  const rows = entries.map(entry => [
    entry.documentNumber,
    entry.date,
    entry.supplierName || entry.supplier,
    entry.materialName,
    entry.quantity,
    entry.unit,
    entry.notes
  ]);

  exportToCSV({
    filename: filename || `الإدخالات_${new Date().toISOString().split('T')[0]}.csv`,
    headers,
    data: rows,
    delimiter: ';'
  });
}

/**
 * Export inventory data to CSV
 */
export function exportInventoryToCSV(inventoryData: any[], filename?: string): void {
  const headers = ['المادة', 'الوحدة', 'الرصيد النظامي', 'الرصيد الفعلي', 'الفرق', 'الحالة'];
  
  const rows = inventoryData.map(item => [
    item.materialName,
    item.unit,
    item.systemQuantity,
    item.actualQuantity,
    item.difference,
    item.status === 'balanced' ? 'متزن' : item.status === 'surplus' ? 'زيادة' : 'عجز'
  ]);

  exportToCSV({
    filename: filename || `جرد_المخزن_${new Date().toISOString().split('T')[0]}.csv`,
    headers,
    data: rows,
    delimiter: ';'
  });
}

/**
 * Export material tracking data to CSV
 */
export function exportMaterialTrackingToCSV(material: { movements: any[], materialName: string }, filename?: string): void {
  const headers = ['التاريخ', 'النوع', 'رقم المستند', 'الكمية', 'الرصيد', 'الجهة', 'ملاحظات'];
  
  const rows = material.movements.map(m => [
    m.date,
    m.type === 'entry' ? 'إدخال' : 'إخراج',
    m.documentNumber,
    m.quantity,
    m.balance,
    m.source,
    m.notes
  ]);

  exportToCSV({
    filename: filename || `تقرير_${material.materialName}_${new Date().toISOString().split('T')[0]}.csv`,
    headers,
    data: rows,
    delimiter: ';'
  });
}
