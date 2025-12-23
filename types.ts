
export enum CuttingType {
  RAGLAN = 'Raglan',
  REGULER = 'Reguler/Oblong'
}

export enum CollarType {
  STANDAR = 'Standar',
  POLO = 'Polo',
  VNECK = 'V-Neck'
}

export enum Gender {
  MALE = 'Pria',
  FEMALE = 'Wanita'
}

export enum AgeType {
  DEWASA = 'Dewasa',
  ANAK = 'Anak-Anak'
}

export interface SizeEntry {
  size: string;
  shortSleeve: number;
  longSleeve: number;
  singlet: number;
}

export interface JerseyOrder {
  customerName: string;
  phone: string;
  date: string;
  poNumber: string;
  fabric: string;
  cutting: CuttingType;
  collar: CollarType;
  singletCollar: CollarType;
  age: AgeType;
  maleSizes: SizeEntry[];
  femaleSizes: SizeEntry[];
}

export interface OrderHistoryItem {
  Timestamp: string;
  "No PO": string;
  "Nama Pemesan": string;
  "No Telp": string;
  Tanggal: string;
  Bahan: string;
  Umur: string;
  Gender: string;
  Lengan: string;
  Size: string;
  Qty: number;
  Pola: string;
  Kerah: string;
}

export type AppTab = 'input' | 'history' | 'analytics' | 'rewind' | 'market-trend';
