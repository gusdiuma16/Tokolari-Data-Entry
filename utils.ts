
import * as XLSX from 'xlsx';
import { JerseyOrder, OrderHistoryItem } from './types';

export const toRoman = (num: number): string => {
  const roman: { [key: number]: string } = {
    1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI',
    7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII'
  };
  return roman[num] || '';
};

export const generatePONumber = (dateStr: string): string => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const romanMonth = toRoman(date.getMonth() + 1);
  const year = date.getFullYear();
  return `/PO/${romanMonth}/${year}`;
};

export const exportToExcel = (order: JerseyOrder) => {
  const data: any[] = [];
  data.push(['Jersey Custom Order Details']);
  data.push(['']);
  data.push(['PO Number', order.poNumber]);
  data.push(['Customer Name', order.customerName]);
  data.push(['Phone', order.phone]);
  data.push(['Order Date', order.date]);
  data.push(['Fabric', order.fabric]);
  data.push(['Age Category', order.age]);
  data.push(['Cutting', order.cutting]);
  data.push(['General Collar', order.collar]);
  data.push(['Singlet Collar', order.singletCollar]);
  data.push(['']);

  const addTable = (title: string, sizes: any[]) => {
    data.push([title]);
    data.push(['Size', 'Short Sleeve', 'Long Sleeve', 'Singlet']);
    sizes.forEach(s => {
      if (s.shortSleeve > 0 || s.longSleeve > 0 || s.singlet > 0) {
        data.push([s.size, s.shortSleeve, s.longSleeve, s.singlet]);
      }
    });
    data.push(['']);
  };

  addTable('Male Category', order.maleSizes);
  addTable('Female Category', order.femaleSizes);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, 'Jersey Order');
  XLSX.writeFile(wb, `Jersey_Order_${order.customerName.replace(/\s+/g, '_')}.xlsx`);
};

export const saveToGoogleSheet = async (url: string, order: JerseyOrder, previewItems: any[]) => {
  if (!url) throw new Error("Google Script URL belum diatur.");
  const payload = {
    poNumber: order.poNumber,
    customerName: order.customerName,
    phone: order.phone,
    date: order.date,
    fabric: order.fabric,
    age: order.age,
    items: previewItems
  };
  
  // Menggunakan fetch standar untuk GAS Web App
  return await fetch(url, {
    method: 'POST',
    mode: 'no-cors', // Penting untuk menghindari preflight CORS jika tidak memerlukan response body detail
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const fetchOrders = async (url: string): Promise<OrderHistoryItem[]> => {
  if (!url) return [];
  // Cek apakah URL adalah placeholder bawaan yang mungkin mati
  if (url.includes("AKfycbzBHsel7cVIOcmLNDNXYGrXrI9q7ywe4E8JCaJlMpJ-cbKKUZTLyXIAwYaRfgkHA1BV")) {
    console.warn("Menggunakan URL placeholder. Data mungkin tidak muncul.");
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow'
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.error("Fetch error details:", e);
    throw e; // Lemparkan error agar ditangkap UI
  }
};
