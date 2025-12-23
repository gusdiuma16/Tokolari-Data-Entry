
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, Download, Package, Info, AlertCircle, User, Shirt, 
  Calculator, ShoppingBag, CloudUpload, Loader2, X, CheckCircle, 
  HelpCircle, LayoutDashboard, History, BarChart3, Sparkles, Trophy,
  ChevronRight, Search, Zap, Star, Settings, TrendingUp, TrendingDown,
  Target, Lightbulb, ArrowUpRight, ArrowDownRight, Presentation,
  Calendar, Menu, ChevronLeft
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { 
  CuttingType, CollarType, SizeEntry, Gender, AgeType,
  AppTab, OrderHistoryItem
} from './types';
import { generatePONumber, exportToExcel, saveToGoogleSheet, fetchOrders } from './utils';

/**
 * KONFIGURASI ENDPOINT URL
 * Ganti dengan URL Web App dari Google Apps Script Anda.
 */
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyY8KlWbYso-7NMr-dM3NIB1OuhWeNiTTRTn4o_6Lz6sF-pyI_klGiPIHt-wcGJH8RU/exec"; 

const INITIAL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];

const App: React.FC = () => {
  // Navigation & UI State
  const [activeTab, setActiveTab] = useState<AppTab>('input');

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [fabric, setFabric] = useState('');
  const [age, setAge] = useState<AgeType>(AgeType.DEWASA);
  const [cutting, setCutting] = useState<CuttingType>(CuttingType.RAGLAN);
  const [collar, setCollar] = useState<CollarType>(CollarType.STANDAR);
  const [singletCollar, setSingletCollar] = useState<CollarType>(CollarType.STANDAR);
  
  const [availableSizes, setAvailableSizes] = useState<string[]>(INITIAL_SIZES);
  const [maleSizes, setMaleSizes] = useState<SizeEntry[]>(
    INITIAL_SIZES.map(s => ({ size: s, shortSleeve: 0, longSleeve: 0, singlet: 0 }))
  );
  const [femaleSizes, setFemaleSizes] = useState<SizeEntry[]>(
    INITIAL_SIZES.map(s => ({ size: s, shortSleeve: 0, longSleeve: 0, singlet: 0 }))
  );

  // App State
  const [isSaving, setIsSaving] = useState(false);
  const [historyData, setHistoryData] = useState<OrderHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [aiInsight, setAiInsight] = useState<string>('');
  const [marketStrategy, setMarketStrategy] = useState<string>('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [notification, setNotification] = useState<{type: 'success' | 'error', message: string} | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const poNumber = useMemo(() => generatePONumber(date), [date]);

  useEffect(() => {
    if (activeTab === 'history' || activeTab === 'analytics' || activeTab === 'rewind' || activeTab === 'market-trend') {
      loadHistory();
    }
  }, [activeTab]);

  const loadHistory = async () => {
    if (!SCRIPT_URL) {
      setFetchError("URL Google Script belum diatur di dalam kode.");
      return;
    }
    setIsLoadingHistory(true);
    setFetchError(null);
    try {
      const data = await fetchOrders(SCRIPT_URL);
      setHistoryData(data);
    } catch (e: any) {
      setFetchError("Gagal mengambil data dari cloud.");
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const trendData = useMemo(() => {
    const monthlyData: { [key: string]: number } = {};
    historyData.forEach(item => {
      if (!item.Tanggal) return;
      const dateObj = new Date(item.Tanggal);
      const key = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[key] = (monthlyData[key] || 0) + Number(item.Qty || 0);
    });

    const sortedKeys = Object.keys(monthlyData).sort();
    return sortedKeys.map((key, index) => {
      const current = monthlyData[key];
      const previous = index > 0 ? monthlyData[sortedKeys[index - 1]] : current;
      const diff = current - previous;
      const percent = previous !== 0 ? (diff / previous) * 100 : 0;
      return { month: key, qty: current, percent };
    });
  }, [historyData]);

  const leaderboard = useMemo(() => {
    const customerMap: { [key: string]: { name: string, phone: string, total: number } } = {};
    historyData.forEach(item => {
      const name = item["Nama Pemesan"] || 'Unknown';
      const phone = item["No Telp"] || '';
      const qty = Number(item.Qty || 0);
      if (!customerMap[name]) {
        customerMap[name] = { name, phone, total: 0 };
      }
      customerMap[name].total += qty;
    });
    return Object.values(customerMap)
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [historyData]);

  const rewindStats = useMemo(() => {
    if (historyData.length === 0) return null;
    let totalPcs = 0;
    const userMap: { [key: string]: number } = {};
    const fabricMap: { [key: string]: number } = {};
    const sizeMap: { [key: string]: number } = {};
    historyData.forEach(item => {
      const qty = Number(item.Qty || 0);
      totalPcs += qty;
      const name = item["Nama Pemesan"] || 'Unknown';
      userMap[name] = (userMap[name] || 0) + qty;
      const fab = item.Bahan || 'Unknown';
      fabricMap[fab] = (fabricMap[fab] || 0) + qty;
      const sz = item.Size || 'Unknown';
      sizeMap[sz] = (sizeMap[sz] || 0) + qty;
    });
    const sortedUsers = Object.entries(userMap).sort((a, b) => b[1] - a[1]);
    const topUser = sortedUsers.length > 0 ? { name: sortedUsers[0][0], total: sortedUsers[0][1] } : { name: '-', total: 0 };
    const topFabric = Object.entries(fabricMap).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
    const topSize = Object.entries(sizeMap).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
    return { totalPcs, topUser, topFabric, topSize };
  }, [historyData]);

  const totals = useMemo(() => {
    const maleShort = maleSizes.reduce((acc, s) => acc + s.shortSleeve, 0);
    const maleLong = maleSizes.reduce((acc, s) => acc + s.longSleeve, 0);
    const maleSinglet = maleSizes.reduce((acc, s) => acc + s.singlet, 0);
    const femaleShort = femaleSizes.reduce((acc, s) => acc + s.shortSleeve, 0);
    const femaleLong = femaleSizes.reduce((acc, s) => acc + s.longSleeve, 0);
    const femaleSinglet = femaleSizes.reduce((acc, s) => acc + s.singlet, 0);
    return {
      male: { total: maleShort + maleLong + maleSinglet },
      female: { total: femaleShort + femaleLong + femaleSinglet },
      categories: { short: maleShort + femaleShort, long: maleLong + femaleLong, singlet: maleSinglet + femaleSinglet },
      grandTotal: maleShort + maleLong + maleSinglet + femaleShort + femaleLong + femaleSinglet
    };
  }, [maleSizes, femaleSizes]);

  const handleUpdateSize = (gender: Gender, size: string, field: keyof SizeEntry, value: string) => {
    const numValue = value === '' ? 0 : Math.max(0, parseInt(value, 10) || 0);
    const updateFn = gender === Gender.MALE ? setMaleSizes : setFemaleSizes;
    updateFn(prev => prev.map(item => item.size === size ? { ...item, [field]: numValue } : item));
  };

  const handleAddSize = () => {
    const lastSize = availableSizes[availableSizes.length - 1];
    let nextSize = (lastSize === 'XXL') ? '3XL' : (lastSize.includes('XL') ? (parseInt(lastSize) + 1 || 3) + 'XL' : 'XL');
    setAvailableSizes([...availableSizes, nextSize]);
    setMaleSizes([...maleSizes, { size: nextSize, shortSleeve: 0, longSleeve: 0, singlet: 0 }]);
    setFemaleSizes([...femaleSizes, { size: nextSize, shortSleeve: 0, longSleeve: 0, singlet: 0 }]);
  };

  const handleSave = async () => {
    if (!customerName || !fabric || totals.grandTotal === 0) {
      setNotification({ type: 'error', message: 'Harap isi Nama, Bahan, dan Jumlah Pesanan.' });
      return;
    }
    setIsSaving(true);
    try {
      await saveToGoogleSheet(SCRIPT_URL, {
        customerName, phone, date, poNumber, fabric, age, cutting, collar, singletCollar, maleSizes, femaleSizes
      }, previewItems);
      setNotification({ type: 'success', message: 'Pesanan Berhasil Disimpan!' });
    } catch (e) {
      setNotification({ type: 'error', message: 'Gagal Menyimpan ke Cloud.' });
    } finally {
      setIsSaving(false);
    }
  };

  const previewItems = useMemo(() => {
    const items: any[] = [];
    let counter = 1;
    const process = (sizes: SizeEntry[], gender: Gender) => {
      sizes.forEach(s => {
        if (s.shortSleeve > 0) items.push({ id: counter++, qty: s.shortSleeve, pola: cutting, gender, lengan: 'Pendek', kerah: collar, size: s.size, age });
        if (s.longSleeve > 0) items.push({ id: counter++, qty: s.longSleeve, pola: cutting, gender, lengan: 'Panjang', kerah: collar, size: s.size, age });
        if (s.singlet > 0) items.push({ id: counter++, qty: s.singlet, pola: cutting, gender, lengan: 'Singlet', kerah: singletCollar, size: s.size, age });
      });
    };
    process(maleSizes, Gender.MALE);
    process(femaleSizes, Gender.FEMALE);
    return items;
  }, [maleSizes, femaleSizes, cutting, collar, singletCollar, age]);

  const generateMarketAI = async () => {
    if (trendData.length === 0) return;
    setIsGeneratingAI(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Analisis data tren pasar produksi jersey berikut: ${JSON.stringify(trendData)}. 
      Berikan analisis dalam poin-poin tentang performa penjualan, strategi pemasaran yang direkomendasikan, dan proyeksi bulan depan.`;
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt
      });
      const text = response.text || "Gagal menghasilkan analisis AI.";
      if (activeTab === 'market-trend') {
        setMarketStrategy(text);
      } else {
        setAiInsight(text);
      }
    } catch (e) {
      const errorMessage = "Terjadi kesalahan saat menghubungi AI Intelligence.";
      if (activeTab === 'market-trend') {
        setMarketStrategy(errorMessage);
      } else {
        setAiInsight(errorMessage);
      }
    } finally {
      setIsGeneratingAI(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-inter">
      {/* Desktop Sidebar - Fixed Minimized (Icons only) */}
      <aside className="hidden md:flex bg-slate-900 text-white flex-col sticky top-0 h-screen shadow-2xl z-50 w-20 transition-all duration-300">
        <div className="p-6 border-b border-slate-800 flex items-center justify-center relative overflow-hidden">
          <div className="bg-indigo-500 p-2.5 rounded-2xl shadow-lg shadow-indigo-500/30 shrink-0">
            <Shirt className="w-7 h-7" />
          </div>
        </div>
        
        <nav className="flex-1 p-3 space-y-2 overflow-y-auto overflow-x-hidden scrollbar-none">
          <NavBtn icon={<LayoutDashboard />} label="Input Pesanan" active={activeTab === 'input'} onClick={() => setActiveTab('input')} />
          <NavBtn icon={<History />} label="Data Riwayat" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
          <NavBtn icon={<TrendingUp />} label="Tren Pasar" active={activeTab === 'market-trend'} onClick={() => setActiveTab('market-trend')} />
          <NavBtn icon={<BarChart3 />} label="Analitik AI" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
          <NavBtn icon={<Sparkles />} label="Jersey Rewind" active={activeTab === 'rewind'} onClick={() => setActiveTab('rewind')} />
        </nav>

        <div className="p-3 border-t border-slate-800">
          <div className="bg-slate-800/50 rounded-2xl p-2 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></div>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 flex justify-around items-center px-2 py-3 z-[100] h-18 shadow-2xl">
        <MobileNavBtn icon={<LayoutDashboard />} label="Input" active={activeTab === 'input'} onClick={() => setActiveTab('input')} />
        <MobileNavBtn icon={<History />} label="Data" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
        <MobileNavBtn icon={<TrendingUp />} label="Trend" active={activeTab === 'market-trend'} onClick={() => setActiveTab('market-trend')} />
        <MobileNavBtn icon={<BarChart3 />} label="AI" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
        <MobileNavBtn icon={<Sparkles />} label="Rewind" active={activeTab === 'rewind'} onClick={() => setActiveTab('rewind')} />
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-24 md:pb-0 scroll-smooth">
        <header className="bg-white/90 backdrop-blur-md border-b sticky top-0 z-40 px-6 md:px-8 py-4 flex justify-between items-center transition-all">
          <div className="flex flex-col">
            <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] leading-none mb-1">
              {activeTab === 'input' && "Production Queue"}
              {activeTab === 'history' && "Database Center"}
              {activeTab === 'market-trend' && "Market Intelligence"}
              {activeTab === 'analytics' && "AI Optimization"}
              {activeTab === 'rewind' && "Annual Review"}
            </p>
            <h2 className="text-lg md:text-xl font-black text-slate-800 capitalize tracking-tight flex items-center gap-2">
              {activeTab === 'input' && "Input Pesanan Baru"}
              {activeTab === 'history' && "Riwayat Pesanan"}
              {activeTab === 'market-trend' && "Tren & Strategi"}
              {activeTab === 'analytics' && "Analitik Pelanggan"}
              {activeTab === 'rewind' && "Jersey Rewind 2025"}
            </h2>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowHelp(true)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400" title="Informasi Sistem"><HelpCircle className="w-5 h-5"/></button>
            {activeTab === 'input' && (
               <button 
                onClick={handleSave} 
                disabled={isSaving} 
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 md:px-6 py-2 md:py-2.5 rounded-full font-bold text-xs md:text-sm shadow-xl shadow-indigo-500/20 flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
               >
                 {isSaving ? <Loader2 className="w-4 h-4 animate-spin"/> : <CloudUpload className="w-4 h-4"/>}
                 <span className="hidden sm:inline">{isSaving ? 'Menyimpan...' : 'Sync to Cloud'}</span>
                 <span className="sm:hidden">Save</span>
               </button>
            )}
          </div>
        </header>

        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
          {activeTab === 'market-trend' && (
            <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
               <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                 <div className="lg:col-span-2 bg-white rounded-[1.5rem] md:rounded-[2.5rem] shadow-sm border p-6 md:p-10 space-y-6 md:space-y-8">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em]">Volume Produksi</p>
                        <h3 className="text-xl md:text-3xl font-black text-slate-900 tracking-tight">Performa Bulanan</h3>
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-slate-50 rounded-xl md:rounded-2xl border border-slate-100">
                        <Calendar className="w-3 h-3 md:w-4 md:h-4 text-slate-400" />
                        <span className="text-[10px] md:text-xs font-bold text-slate-600">Jan - Des 2025</span>
                      </div>
                    </div>
                    <div className="h-48 md:h-64 flex items-end justify-between gap-2 md:gap-4 pt-4 border-b border-dashed border-slate-100">
                      {trendData.length > 0 ? trendData.map((d, i) => {
                        const maxQty = Math.max(...trendData.map(td => td.qty));
                        const height = (d.qty / maxQty) * 100;
                        return (
                          <div key={i} className="flex-1 flex flex-col items-center gap-2 md:gap-4 group relative">
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-2 py-1 rounded-lg text-[8px] md:text-[10px] font-black opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow-xl pointer-events-none whitespace-nowrap">
                              {d.qty} PCS
                            </div>
                            <div 
                              className={`w-full rounded-t-lg md:rounded-t-2xl transition-all duration-500 ${d.percent >= 0 ? 'bg-indigo-500/80 hover:bg-indigo-600' : 'bg-rose-500/80 hover:bg-rose-600'}`} 
                              style={{ height: `${height}%` }}
                            ></div>
                            <div className="text-[8px] md:text-[9px] font-black text-slate-400 uppercase tracking-tighter truncate w-full text-center">
                              {d.month.split('-')[1]}
                            </div>
                          </div>
                        );
                      }) : <div className="w-full flex items-center justify-center text-slate-300 font-bold italic h-full">Belum ada data bulanan...</div>}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 pt-4">
                      {trendData.slice(-4).map((d, i) => (
                        <div key={i} className="bg-slate-50 rounded-2xl md:rounded-3xl p-4 md:p-6 border border-slate-100 space-y-1 md:space-y-2">
                          <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">{d.month}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-lg md:text-xl font-black text-slate-900">{d.qty}</span>
                            <span className={`text-[8px] md:text-[10px] font-black flex items-center gap-0.5 md:gap-1 ${d.percent >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                              {d.percent >= 0 ? <ArrowUpRight className="w-2 h-2 md:w-3 md:h-3"/> : <ArrowDownRight className="w-2 h-2 md:w-3 md:h-3"/>}
                              {Math.abs(d.percent).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                 </div>
                 <div className="bg-indigo-600 rounded-[1.5rem] md:rounded-[2.5rem] shadow-xl shadow-indigo-200 p-8 md:p-10 text-white space-y-6 md:space-y-8 flex flex-col">
                    <div className="bg-white/10 p-3 md:p-4 rounded-2xl md:rounded-3xl w-12 h-12 md:w-14 md:h-14 flex items-center justify-center">
                      <Lightbulb className="w-6 h-6 md:w-8 md:h-8 text-amber-300" />
                    </div>
                    <div className="flex-1 space-y-3 md:space-y-4">
                      <h3 className="text-xl md:text-2xl font-black tracking-tight leading-tight">AI Insights Pasar</h3>
                      <p className="text-indigo-100 text-xs md:text-sm font-medium leading-relaxed opacity-80">Analisis cerdas berdasarkan data riwayat produksi Anda untuk menentukan strategi bulan depan.</p>
                      {marketStrategy ? (
                        <div className="bg-white/10 rounded-2xl md:rounded-3xl p-4 md:p-6 border border-white/10 overflow-y-auto max-h-[300px] md:max-h-[350px] custom-scrollbar prose prose-invert prose-sm">
                          <div className="whitespace-pre-wrap text-xs md:text-sm font-medium text-indigo-50 leading-relaxed animate-in fade-in slide-in-from-bottom-4">
                            {marketStrategy}
                          </div>
                        </div>
                      ) : (
                        <div className="py-8 md:py-12 flex flex-col items-center justify-center text-center space-y-3 md:space-y-4 opacity-40">
                          <Presentation className="w-10 h-10 md:w-12 md:h-12" />
                          <p className="text-[10px] font-bold uppercase tracking-widest leading-tight">Belum ada analisis.<br/>Klik tombol di bawah.</p>
                        </div>
                      )}
                    </div>
                    <button 
                      onClick={generateMarketAI} 
                      disabled={isGeneratingAI || trendData.length === 0} 
                      className="w-full bg-white text-indigo-600 py-4 md:py-5 rounded-2xl md:rounded-3xl font-black text-[10px] md:text-xs uppercase tracking-[0.2em] shadow-lg hover:shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                      {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin"/> : <Zap className="w-4 h-4 fill-indigo-600"/>}
                      {isGeneratingAI ? "Memproses..." : "Minta Strategi AI"}
                    </button>
                 </div>
               </div>
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
                  <StatusCard icon={<TrendingUp />} label="Status Pasar" value={trendData.length > 1 && trendData[trendData.length - 1].percent >= 0 ? "Kenaikan Positif" : "Stagnan"} color="emerald" />
                  <StatusCard icon={<Target />} label="Fokus Target" value="Skala Institusi" color="indigo" />
                  <StatusCard icon={<Star />} label="Potensi Musim" value="Turnamen Olahraga" color="amber" />
               </div>
            </div>
          )}

          {activeTab === 'input' && (
            <div className="space-y-6 md:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <section className="bg-white rounded-[1.5rem] md:rounded-3xl shadow-sm border p-6 md:p-8">
                 <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 md:mb-6">Data Pemesanan Utama</h3>
                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                    <InputGroup label="Nama Pemesan" value={customerName} onChange={setCustomerName} required placeholder="Contoh: PT. Maju Jaya" />
                    <InputGroup label="No Telepon" value={phone} onChange={setPhone} placeholder="08..." />
                    <InputGroup label="Tanggal Order" value={date} onChange={setDate} type="date" />
                    <InputGroup label="ID PO (Auto)" value={poNumber} readOnly className="font-mono text-indigo-600 font-bold bg-slate-50" />
                    <InputGroup label="Bahan Kain" value={fabric} onChange={setFabric} placeholder="Dryfit Milano" />
                    <SelectGroup label="Kategori Umur" value={age} options={Object.values(AgeType)} onChange={setAge as any} />
                    <SelectGroup label="Varian Cutting" value={cutting} options={Object.values(CuttingType)} onChange={setCutting as any} />
                    <SelectGroup label="Model Kerah" value={collar} options={Object.values(CollarType)} onChange={setCollar as any} />
                    <SelectGroup label="Kerah Singlet" value={singletCollar} options={Object.values(CollarType)} onChange={setCollar as any} disabled={totals.categories.singlet === 0} />
                 </div>
              </section>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-8">
                <SizeMatrixTable title="Gender Pria" gender={Gender.MALE} data={maleSizes} onUpdate={handleUpdateSize} onAdd={handleAddSize} color="indigo" />
                <SizeMatrixTable title="Gender Wanita" gender={Gender.FEMALE} data={femaleSizes} onUpdate={handleUpdateSize} onAdd={handleAddSize} color="rose" />
              </div>
              <section className="bg-white rounded-[1.5rem] md:rounded-3xl shadow-sm border overflow-hidden">
                <div className="bg-slate-900 p-4 md:p-6 flex justify-between items-center text-white">
                  <h3 className="font-black text-xs md:text-sm uppercase tracking-widest flex items-center gap-2 text-white">
                    <Package className="w-4 h-4 text-indigo-400"/> Preview Produksi ({previewItems.length} Varian)
                  </h3>
                  <div className="flex items-center gap-4">
                    <span className="hidden sm:block text-[10px] font-bold text-slate-400">Total PCS: {totals.grandTotal}</span>
                    <span className="bg-indigo-500 px-3 py-1 rounded-full text-[8px] md:text-[10px] font-black uppercase text-white shadow-lg">Live View</span>
                  </div>
                </div>
                <div className="p-4 md:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 bg-slate-50/50">
                  {previewItems.map(item => (
                    <div key={item.id} className="bg-white p-4 md:p-5 rounded-xl md:rounded-2xl border border-slate-100 shadow-sm relative group hover:border-indigo-400 transition-all hover:shadow-xl hover:-translate-y-1">
                      <div className="absolute top-0 right-0 bg-indigo-600 text-white px-2 py-0.5 md:px-3 md:py-1 text-[10px] md:text-xs font-black rounded-bl-xl">{item.qty} pcs</div>
                      <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase mb-0.5 md:mb-1 tracking-widest">Variant #{item.id}</p>
                      <p className="font-bold text-sm md:text-base text-slate-800 mb-2 md:mb-3">{item.gender} • {item.age}</p>
                      <div className="space-y-0.5 md:space-y-1 text-[10px] md:text-xs text-slate-600 font-medium">
                        <p><span className="text-slate-400">Pola:</span> {item.pola}</p>
                        <p><span className="text-slate-400">Lengan:</span> {item.lengan}</p>
                        <p><span className="text-slate-400">Kerah:</span> {item.kerah}</p>
                      </div>
                      <div className="mt-3 pt-3 md:mt-4 md:pt-4 border-t border-dashed border-slate-100 font-black text-slate-900 text-xs md:text-sm flex justify-between">
                        <span className="text-indigo-600">Size: {item.size}</span>
                        <span className="text-slate-400 text-[10px] font-bold uppercase">{item.qty} Unit</span>
                      </div>
                    </div>
                  ))}
                  {previewItems.length === 0 && <div className="col-span-full text-center py-16 md:py-20 text-slate-300 font-bold italic text-sm">Input kuantitas pada tabel size untuk memunculkan preview produksi...</div>}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white rounded-[1.5rem] md:rounded-3xl shadow-sm border overflow-hidden animate-in fade-in duration-500">
              <div className="p-6 md:p-8 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                <div>
                  <h3 className="text-lg md:text-xl font-black text-slate-800 tracking-tight">Database Produksi</h3>
                  <p className="text-xs md:text-sm text-slate-500 font-medium mt-1">Menampilkan {historyData.length} data terbaru</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={loadHistory} className="bg-white border text-slate-600 px-4 py-2 rounded-full text-[10px] md:text-xs font-bold hover:bg-slate-50 transition-colors flex items-center gap-2">
                    <Loader2 className={`w-3 h-3 ${isLoadingHistory ? 'animate-spin' : ''}`} /> Refresh
                  </button>
                </div>
              </div>
              {fetchError ? (
                <div className="p-10 md:p-20 text-center space-y-4">
                  <div className="w-12 h-12 md:w-16 md:h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto"><AlertCircle/></div>
                  <p className="text-rose-600 font-bold text-sm md:text-base leading-snug">{fetchError}</p>
                  <button onClick={() => setShowHelp(true)} className="text-indigo-600 text-[10px] md:text-xs font-bold underline">Perbaiki Endpoint URL</button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left min-w-[800px]">
                    <thead className="bg-slate-50 text-slate-400 text-[8px] md:text-[10px] font-black uppercase tracking-widest">
                      <tr>
                        <th className="px-6 md:px-8 py-3 md:py-4">No PO / Tanggal</th>
                        <th className="px-3 md:px-4 py-3 md:py-4">Detail Pemesan</th>
                        <th className="px-3 md:px-4 py-3 md:py-4">Bahan</th>
                        <th className="px-3 md:px-4 py-3 md:py-4">Konfigurasi</th>
                        <th className="px-3 md:px-4 py-3 md:py-4 text-center">Size</th>
                        <th className="px-6 md:px-8 py-3 md:py-4 text-right">Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-[10px] md:text-sm">
                      {isLoadingHistory ? (
                        <tr><td colSpan={6} className="text-center py-20"><Loader2 className="w-6 h-6 md:w-8 md:h-8 animate-spin mx-auto text-indigo-500"/><p className="mt-3 md:mt-4 font-bold text-slate-400 tracking-widest uppercase text-[8px] md:text-[10px]">Mengambil data dari Google Sheets...</p></td></tr>
                      ) : historyData.map((item, idx) => (
                        <tr key={idx} className="hover:bg-indigo-50/20 transition-colors group">
                          <td className="px-6 md:px-8 py-3 md:py-4">
                            <p className="font-black text-slate-900">{item["No PO"]}</p>
                            <p className="text-[8px] md:text-[10px] font-bold text-indigo-400 uppercase tracking-tighter mt-0.5">{item.Tanggal}</p>
                          </td>
                          <td className="px-3 md:px-4 py-3 md:py-4">
                            <p className="font-bold text-slate-800">{item["Nama Pemesan"]}</p>
                            <p className="text-[10px] text-slate-400 font-medium">{item["No Telp"]}</p>
                          </td>
                          <td className="px-3 md:px-4 py-3 md:py-4"><span className="bg-slate-100 px-1.5 py-0.5 rounded text-[8px] md:text-[10px] font-black text-slate-600 uppercase">{item.Bahan}</span></td>
                          <td className="px-3 md:px-4 py-3 md:py-4">
                            <p className="text-[10px] font-medium text-slate-600">{item.Gender} • {item.Lengan}</p>
                            <p className="text-[8px] text-slate-400 font-bold uppercase">{item.Pola}</p>
                          </td>
                          <td className="px-3 md:px-4 py-3 md:py-4 text-center"><span className="font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{item.Size}</span></td>
                          <td className="px-6 md:px-8 py-3 md:py-4 text-right"><span className="font-black text-base md:text-lg text-slate-900">{item.Qty}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
               <section className="bg-white rounded-[1.5rem] md:rounded-3xl shadow-sm border overflow-hidden">
                 <div className="p-6 md:p-8 bg-gradient-to-br from-slate-900 to-indigo-900 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                   <div className="space-y-1">
                     <h3 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-3 text-white uppercase">
                       <Trophy className="w-6 h-6 md:w-8 md:h-8 text-amber-400" /> Top Customers
                     </h3>
                     <p className="text-slate-400 text-[10px] md:text-xs font-medium uppercase tracking-widest opacity-80">Data Loyalitas Pelanggan Teratas</p>
                   </div>
                   <button 
                    onClick={generateMarketAI} 
                    disabled={isGeneratingAI || leaderboard.length === 0} 
                    className="bg-indigo-500 hover:bg-indigo-600 text-white px-5 md:px-8 py-2 md:py-3.5 rounded-full font-black text-[10px] md:text-xs uppercase tracking-widest flex items-center gap-2 shadow-2xl shadow-indigo-500/30 active:scale-95 transition-all disabled:opacity-50 w-full md:w-auto justify-center"
                   >
                     {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin"/> : <Sparkles className="w-4 h-4 text-amber-300"/>}
                     {isGeneratingAI ? "Analisis AI..." : "Minta Insight Analitik"}
                   </button>
                 </div>
                 <div className="grid grid-cols-1 lg:grid-cols-3 md:divide-x border-t">
                    <div className="lg:col-span-2 p-0 overflow-hidden order-2 lg:order-1">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-[8px] md:text-[10px] font-black uppercase text-slate-400 tracking-widest border-b">
                          <tr>
                            <th className="px-6 md:px-8 py-3 md:py-4">Peringkat</th>
                            <th className="px-3 md:px-4 py-3 md:py-4">Nama Pelanggan</th>
                            <th className="px-6 md:px-8 py-3 md:py-4 text-right">Total PCS</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y text-[10px] md:text-sm">
                          {leaderboard.length > 0 ? leaderboard.map((user, i) => (
                            <tr key={i} className="hover:bg-slate-50 transition-colors">
                              <td className="px-6 md:px-8 py-3 md:py-4">
                                <div className={`w-7 h-7 md:w-9 md:h-9 rounded-full flex items-center justify-center font-black text-[10px] md:text-xs ${i === 0 ? 'bg-amber-100 text-amber-600 border border-amber-200' : i === 1 ? 'bg-slate-100 text-slate-500' : i === 2 ? 'bg-orange-100 text-orange-600' : 'bg-slate-50 text-slate-400'}`}>
                                  {i + 1}
                                </div>
                              </td>
                              <td className="px-3 md:px-4 py-3 md:py-4">
                                <p className="font-black text-slate-800 text-xs md:text-base leading-none mb-1">{user.name}</p>
                                <p className="text-[8px] md:text-xs text-slate-400 font-medium tracking-tight">{user.phone}</p>
                              </td>
                              <td className="px-6 md:px-8 py-3 md:py-4 text-right">
                                <p className="text-lg md:text-2xl font-black text-slate-900 tracking-tight">{user.total}</p>
                              </td>
                            </tr>
                          )) : <tr><td colSpan={3} className="text-center py-20 text-slate-400 font-bold italic text-sm">Data riwayat belum tersedia untuk dianalisis...</td></tr>}
                        </tbody>
                      </table>
                    </div>
                    <div className="p-6 md:p-8 bg-slate-50/50 order-1 lg:order-2">
                       <h4 className="text-[8px] md:text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                         <Sparkles className="w-4 h-4 text-amber-400"/> Analisis Strategis AI
                       </h4>
                       {aiInsight ? (
                        <div className="prose prose-sm max-w-none text-slate-600 font-medium leading-relaxed whitespace-pre-wrap animate-in fade-in slide-in-from-right-4 text-xs md:text-sm bg-white p-6 rounded-3xl shadow-inner border">
                          {aiInsight}
                        </div>
                       ) : (
                         <div className="flex flex-col items-center justify-center py-12 md:py-20 text-center text-slate-400 opacity-40">
                           <Zap className="w-10 h-10 md:w-12 md:h-12 mb-4 animate-pulse" />
                           <p className="font-bold text-[10px] md:text-sm px-4">Sistem siap. Klik tombol di bagian header untuk mendapatkan rekomendasi bisnis.</p>
                         </div>
                       )}
                    </div>
                 </div>
               </section>
            </div>
          )}

          {activeTab === 'rewind' && rewindStats && (
            <div className="fixed inset-0 z-[120] bg-slate-950 overflow-y-auto animate-in zoom-in duration-500 scrollbar-none">
               <div className="max-w-4xl mx-auto px-6 md:px-8 py-10 md:py-20 text-white space-y-20 md:space-y-32">
                  <button 
                    onClick={() => setActiveTab('input')} 
                    className="fixed top-4 right-4 md:top-8 md:right-8 bg-white/10 hover:bg-white/20 p-3 md:p-4 rounded-full backdrop-blur-md transition-all z-[130] group"
                  >
                    <X className="group-hover:rotate-90 transition-transform" />
                  </button>
                  <div className="flex flex-col items-center text-center space-y-4 md:space-y-8">
                    <div className="w-16 h-16 md:w-28 md:h-28 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-2xl md:rounded-[2.5rem] rotate-12 flex items-center justify-center shadow-[0_0_50px_rgba(99,102,241,0.5)]">
                      <Star className="w-8 h-8 md:w-14 md:h-14 text-white fill-white" />
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-4xl md:text-8xl font-black tracking-tighter leading-none text-white uppercase italic">2025<br/>Rewind</h2>
                      <p className="text-indigo-400 font-bold uppercase tracking-[0.3em] text-[10px] md:text-sm">Production Summary Experience</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                    <div className="space-y-4 text-center md:text-left">
                       <p className="text-slate-500 font-black uppercase tracking-widest text-[10px] md:text-xs">Total Produksi Sejauh Ini</p>
                       <h3 className="text-7xl md:text-9xl font-black tracking-tighter text-indigo-400 leading-none">{rewindStats.totalPcs}</h3>
                       <p className="text-lg md:text-2xl font-medium text-slate-400 leading-relaxed italic">Unit jersey berkualitas yang telah Anda kirim ke seluruh pelosok negeri.</p>
                    </div>
                    <div className="space-y-4 bg-white/5 p-8 md:p-14 rounded-[2.5rem] md:rounded-[4rem] border border-white/10 backdrop-blur-2xl text-center md:text-left shadow-2xl">
                       <p className="text-indigo-400 font-black uppercase tracking-widest text-[10px] md:text-xs">Pelanggan Paling Loyal</p>
                       <h3 className="text-3xl md:text-5xl font-black tracking-tight text-white leading-tight break-words">{rewindStats.topUser.name}</h3>
                       <div className="flex items-center justify-center md:justify-start gap-4">
                         <span className="text-white font-black text-xl md:text-2xl">{rewindStats.topUser.total} Pcs</span>
                         <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                         <span className="text-slate-500 font-bold text-xs uppercase tracking-widest italic">Hall of Fame</span>
                       </div>
                    </div>
                  </div>
                  <div className="space-y-8 text-center bg-indigo-600/5 p-10 md:p-20 rounded-[3rem] md:rounded-[5rem] border border-indigo-500/10 shadow-inner">
                    <h3 className="text-2xl md:text-5xl font-black text-white italic tracking-tighter uppercase">Katalog Terfavorit 2025</h3>
                    <div className="flex flex-col md:flex-row justify-center items-center gap-10 md:gap-20">
                      <div className="space-y-2 group">
                         <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest group-hover:text-indigo-400 transition-colors">Bahan Paling Populer</p>
                         <p className="text-2xl md:text-4xl font-black text-white tracking-tight">{rewindStats.topFabric[0]}</p>
                      </div>
                      <div className="w-px h-16 bg-white/10 hidden md:block"></div>
                      <div className="space-y-2 group">
                         <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest group-hover:text-purple-400 transition-colors">Size Paling Laku</p>
                         <p className="text-2xl md:text-4xl font-black text-white tracking-tight">Size: {rewindStats.topSize[0]}</p>
                      </div>
                    </div>
                  </div>
                  <div className="pt-20 text-center pb-10">
                    <button 
                      onClick={() => setActiveTab('input')}
                      className="bg-indigo-500 hover:bg-indigo-600 text-white px-10 py-4 rounded-full font-black uppercase tracking-widest text-xs transition-all shadow-[0_0_30px_rgba(99,102,241,0.3)]"
                    >
                      Kembali ke Dashboard
                    </button>
                  </div>
               </div>
            </div>
          )}
        </div>
      </main>

      {/* Manual Modal / Help */}
      {showHelp && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-[0_0_50px_rgba(0,0,0,0.3)] overflow-hidden">
            <div className="p-6 md:p-8 border-b flex justify-between items-center bg-slate-900 text-white">
              <div className="flex items-center gap-3">
                <Info className="text-indigo-400" />
                <h3 className="font-black uppercase tracking-widest text-sm md:text-base">Pusat Informasi Dashboard</h3>
              </div>
              <button onClick={() => setShowHelp(false)} className="hover:bg-white/10 p-2 rounded-full transition-all"><X size={20}/></button>
            </div>
            <div className="p-6 md:p-10 space-y-6 text-xs md:text-sm text-slate-600 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="space-y-2">
                <p className="font-black text-slate-900 uppercase tracking-widest text-[10px] text-indigo-500">Integrasi Cloud</p>
                <p className="leading-relaxed">Sistem ini dirancang untuk terhubung dengan Google Sheets. Pastikan Apps Script Anda di-deploy sebagai Web App dengan akses "Anyone".</p>
              </div>
              <div className="bg-slate-50 p-6 rounded-3xl border border-dashed border-slate-200">
                <p className="font-bold text-slate-800 mb-2">Struktur Script Required:</p>
                <pre className="text-[9px] md:text-[11px] overflow-x-auto text-indigo-700 font-mono">
                  {`function doGet(e) {\n  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();\n  var rows = sheet.getDataRange().getValues();\n  // ... (Logika parsing JSON Anda)\n  return ContentService.createTextOutput(JSON.stringify(data));\n}`}
                </pre>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="bg-indigo-50 p-5 rounded-3xl space-y-2">
                  <p className="font-black text-indigo-600 text-[10px] uppercase">Fitur Mobile</p>
                  <p className="text-[11px] leading-snug">Gunakan navigasi di bagian bawah untuk akses cepat antar menu.</p>
                </div>
                <div className="bg-emerald-50 p-5 rounded-3xl space-y-2">
                  <p className="font-black text-emerald-600 text-[10px] uppercase">Auto PO ID</p>
                  <p className="text-[11px] leading-snug">Nomor PO digenerasi otomatis berdasarkan bulan Romawi dan tahun berjalan.</p>
                </div>
              </div>
              <button 
                onClick={() => setShowHelp(false)} 
                className="w-full bg-indigo-600 text-white py-4 md:py-5 rounded-3xl font-black uppercase text-[11px] md:text-xs tracking-[0.2em] shadow-xl hover:bg-indigo-700 transition-all mt-4"
              >
                Paham & Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* System Notifications */}
      {notification && (
        <div className={`fixed bottom-22 md:bottom-10 right-4 md:right-10 z-[200] px-6 py-4 md:px-10 md:py-6 rounded-2xl md:rounded-[2.5rem] shadow-2xl flex items-center gap-4 md:gap-6 animate-in slide-in-from-right duration-500 border-b-4 ${notification.type === 'success' ? 'bg-emerald-600 text-white border-emerald-800' : 'bg-rose-600 text-white border-rose-800'}`}>
          {notification.type === 'success' ? <CheckCircle className="w-6 h-6 md:w-8 md:h-8"/> : <AlertCircle className="w-6 h-6 md:w-8 md:h-8"/>}
          <div className="pr-6 md:pr-10 border-r border-white/20 text-white">
            <p className="font-black text-[10px] md:text-sm uppercase tracking-[0.2em] leading-none mb-1">{notification.type === 'success' ? 'Success' : 'Attention'}</p>
            <p className="text-[10px] md:text-xs font-bold opacity-90 leading-snug">{notification.message}</p>
          </div>
          <button onClick={() => setNotification(null)} className="hover:bg-white/20 p-2 rounded-full transition-all text-white"><X className="w-4 h-4 md:w-5 md:h-5"/></button>
        </div>
      )}
    </div>
  );
};

// --- STYLED COMPONENTS ---

const NavBtn = ({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick} 
    title={label}
    className={`w-full flex items-center justify-center transition-all group font-black text-xs p-4 rounded-2xl relative overflow-hidden ${active ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-600/40' : 'text-slate-500 hover:bg-slate-800/80 hover:text-white'}`}
  >
    <span className={`transition-all shrink-0 ${active ? 'scale-110' : 'group-hover:scale-110 group-hover:text-indigo-400'}`}>
      {React.cloneElement(icon as React.ReactElement<any>, { size: 18 })}
    </span>
  </button>
);

const MobileNavBtn = ({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick} 
    className={`flex flex-col items-center justify-center gap-1.5 flex-1 h-full transition-all rounded-xl relative ${active ? 'text-indigo-400' : 'text-slate-500'}`}
  >
    {active && <div className="absolute -top-1 w-12 h-1 bg-indigo-500 rounded-full shadow-[0_0_10px_#6366f1]"></div>}
    <span className={`transition-all ${active ? 'scale-125' : 'group-hover:scale-110'}`}>{React.cloneElement(icon as React.ReactElement<any>, { size: 22 })}</span>
    <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
  </button>
);

const InputGroup = ({ label, value, onChange, placeholder, type = "text", readOnly = false, required = false, className = "" }: any) => (
  <div className="space-y-1.5">
    <label className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
      {label} {required && <span className="text-rose-500">*</span>}
    </label>
    <input 
      type={type} 
      value={value} 
      readOnly={readOnly} 
      onChange={e => onChange?.(e.target.value)} 
      placeholder={placeholder} 
      className={`w-full border-slate-200 rounded-xl md:rounded-2xl p-3 md:p-3.5 text-xs md:text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none bg-slate-50/50 hover:bg-white ${className}`} 
    />
  </div>
);

const SelectGroup = ({ label, value, options, onChange, disabled = false }: any) => (
  <div className="space-y-1.5">
    <label className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">{label}</label>
    <select 
      disabled={disabled} 
      value={value} 
      onChange={e => onChange(e.target.value)} 
      className="w-full border-slate-200 rounded-xl md:rounded-2xl p-3 md:p-3.5 text-xs md:text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none bg-slate-50/50 hover:bg-white appearance-none cursor-pointer disabled:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed"
    >
      {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
    </select>
  </div>
);

const StatusCard = ({ icon, label, value, color }: { icon: any, label: string, value: string, color: string }) => {
  const colorMap: any = {
    emerald: 'bg-emerald-100 text-emerald-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    amber: 'bg-amber-100 text-amber-600'
  };
  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl md:rounded-[2.5rem] border shadow-sm flex items-center gap-4 md:gap-6 hover:shadow-lg transition-all group cursor-default">
      <div className={`${colorMap[color]} p-4 md:p-5 rounded-2xl md:rounded-3xl shrink-0 transition-transform group-hover:scale-110`}>
        {React.cloneElement(icon as React.ReactElement<any>, { className: 'w-6 h-6 md:w-8 md:h-8' })}
      </div>
      <div className="min-w-0">
        <p className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] truncate mb-0.5 md:mb-1">{label}</p>
        <h4 className="text-sm md:text-xl font-black text-slate-900 truncate leading-tight">{value}</h4>
      </div>
    </div>
  );
};

const SizeMatrixTable = ({ title, gender, data, onUpdate, onAdd, color }: any) => (
  <div className="bg-white rounded-[1.5rem] md:rounded-[2.5rem] shadow-sm border overflow-hidden transition-all hover:shadow-xl">
    <div className={`p-5 md:p-6 flex justify-between items-center bg-${color}-600 text-white`}>
      <div className="flex items-center gap-3">
        <User className="w-4 h-4 opacity-50" />
        <h3 className="font-black text-[10px] md:text-xs uppercase tracking-[0.2em] text-white">Size {title}</h3>
      </div>
      <div className={`bg-white/20 px-3 py-1 rounded-full text-[9px] md:text-[10px] font-black tracking-widest uppercase`}>Matrix</div>
    </div>
    <div className="overflow-x-auto custom-scrollbar">
      <table className="w-full text-left">
        <thead className="bg-slate-50 text-[9px] md:text-[10px] font-black uppercase text-slate-400 tracking-widest border-b">
          <tr>
            <th className="px-5 md:px-8 py-4">Size</th>
            <th className="px-2 md:px-4 py-4 text-center">Short</th>
            <th className="px-2 md:px-4 py-4 text-center">Long</th>
            <th className="px-2 md:px-4 py-4 text-center">Singlet</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.map((row: SizeEntry) => (
            <tr key={row.size} className="hover:bg-slate-50/50 transition-colors">
              <td className="px-5 md:px-8 py-3 md:py-3.5 font-black text-xs md:text-sm text-slate-800">{row.size}</td>
              <td className="px-1 md:px-2 py-1.5">
                <input 
                  type="number" 
                  min="0" 
                  value={row.shortSleeve || ''} 
                  onChange={e => onUpdate(gender, row.size, 'shortSleeve', e.target.value)} 
                  className="w-full text-center border border-slate-100 bg-slate-50/50 rounded-xl p-2.5 md:p-3 text-xs font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" 
                  placeholder="0" 
                />
              </td>
              <td className="px-1 md:px-2 py-1.5">
                <input 
                  type="number" 
                  min="0" 
                  value={row.longSleeve || ''} 
                  onChange={e => onUpdate(gender, row.size, 'longSleeve', e.target.value)} 
                  className="w-full text-center border border-slate-100 bg-slate-50/50 rounded-xl p-2.5 md:p-3 text-xs font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" 
                  placeholder="0" 
                />
              </td>
              <td className="px-1 md:px-2 py-1.5">
                <input 
                  type="number" 
                  min="0" 
                  value={row.singlet || ''} 
                  onChange={e => onUpdate(gender, row.size, 'singlet', e.target.value)} 
                  className="w-full text-center border border-slate-100 bg-slate-50/50 rounded-xl p-2.5 md:p-3 text-xs font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" 
                  placeholder="0" 
                />
              </td>
            </tr>
          ))}
          <tr className="bg-slate-50/30">
            <td colSpan={4} className="px-6 md:px-8 py-6 text-center">
              <button 
                onClick={onAdd} 
                className="bg-white border-2 border-dashed border-slate-300 hover:border-indigo-500 text-slate-400 hover:text-indigo-600 px-8 py-3.5 rounded-2xl text-[9px] md:text-[10px] font-black transition-all group flex items-center mx-auto gap-3 uppercase tracking-widest active:scale-95"
              >
                <Plus className="w-3 h-3 group-hover:rotate-90 transition-transform"/> Tambahkan Variasi Size
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
);

export default App;
