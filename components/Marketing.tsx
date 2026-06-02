
import React, { useState, useEffect, useRef } from 'react';
import { Customer, Product, AppSettings } from '../types';
import { generateWinBackMessage, generateDailyRepeatOffer } from '../services/geminiService';
import * as StorageService from '../services/storageService';
import { Megaphone, Users, Grid, QrCode, Send, Copy, RefreshCw, CheckSquare, Square, Download, Share2, Sparkles, Heart, Zap, History, Loader2 } from 'lucide-react';

declare const QRious: any;

interface Props {
  customers: Customer[];
  products: Product[];
  settings: AppSettings;
}

type Tab = 'winback' | 'daily' | 'catalog' | 'qr';

export const Marketing: React.FC<Props> = ({ customers, products, settings }) => {
  const [activeTab, setActiveTab] = useState<Tab>('daily');
  
  // --- DAILY OFFER STATE ---
  const [repeatCustomers, setRepeatCustomers] = useState<{customer: Customer, frequency: number}[]>([]);
  const [dailyMsg, setDailyMsg] = useState('');
  const [dailyLoading, setDailyLoading] = useState(false);
  const [selectedDaily, setSelectedDaily] = useState<Customer | null>(null);

  // --- WIN BACK STATE ---
  const [inactiveCustomers, setInactiveCustomers] = useState<{c: Customer, days: number}[]>([]);
  const [winBackMsg, setWinBackMsg] = useState('');
  const [loadingMsg, setLoadingMsg] = useState(false);
  const [targetCustomer, setTargetCustomer] = useState<Customer | null>(null);

  // --- CATALOG & QR STATE ---
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [catalogText, setCatalogText] = useState('');
  const [qrValue, setQrValue] = useState(`https://wa.me/${settings.shopPhone}`);
  const [qrTitle, setQrTitle] = useState('Scan to Chat');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const today = new Date();
    // Logic for win-back
    const inactiveList = customers.map(c => {
        let lastDate = c.joinedDate ? new Date(c.joinedDate) : new Date(0);
        if (c.purchases.length > 0) {
            lastDate = new Date(c.purchases[c.purchases.length - 1].date);
        }
        const diff = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        return { c, days: diff };
    }).filter(item => item.days > 30);
    setInactiveCustomers(inactiveList.sort((a,b) => b.days - a.days));

    // Logic for Daily Repeaters
    setRepeatCustomers(StorageService.getDailyRepeatCustomers());
  }, [customers]);

  useEffect(() => {
      if (activeTab === 'qr' && canvasRef.current) generateQR();
  }, [qrValue, activeTab]);

  const handleGenerateDaily = async (c: Customer, freq: number) => {
      setSelectedDaily(c);
      setDailyLoading(true);
      const msg = await generateDailyRepeatOffer(c, freq);
      setDailyMsg(msg);
      setDailyLoading(false);
  };

  const handleGenerateWinBack = async (c: Customer, days: number) => {
      setTargetCustomer(c);
      setLoadingMsg(true);
      const msg = await generateWinBackMessage(c.name, days, settings.shopName);
      setWinBackMsg(msg);
      setLoadingMsg(false);
  };

  const sendWhatsApp = (phone: string, text: string) => {
      const cleanPhone = phone.replace(/[^0-9]/g, '');
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const generateQR = () => {
      if (typeof QRious !== 'undefined') {
          new QRious({ element: canvasRef.current, value: qrValue, size: 250, level: 'H' });
      }
  };

  return (
    <div className="flex flex-col h-full space-y-4 max-w-6xl mx-auto overflow-hidden">
      <div className="shrink-0 space-y-4">
        <div className="flex justify-between items-center px-1">
            <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Growth Hub</h2>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Extension tools for daily sales</p>
            </div>
            <div className="hidden md:flex gap-2">
                 <div className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-[10px] font-black border border-teal-100 uppercase">Extension Active</div>
            </div>
        </div>

        <div className="flex bg-white p-1 rounded-2xl border border-slate-200 w-full overflow-x-auto no-scrollbar shadow-sm">
            <button onClick={() => setActiveTab('daily')} className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'daily' ? 'bg-teal-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}>
                <Zap size={14} /> Daily Repeat
            </button>
            <button onClick={() => setActiveTab('winback')} className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'winback' ? 'bg-orange-100 text-orange-700' : 'text-slate-400 hover:text-slate-600'}`}>
                <Users size={14} /> Win-Back
            </button>
            <button onClick={() => setActiveTab('catalog')} className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'catalog' ? 'bg-blue-100 text-blue-700' : 'text-slate-400 hover:text-slate-600'}`}>
                <Grid size={14} /> Catalog
            </button>
            <button onClick={() => setActiveTab('qr')} className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'qr' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-600'}`}>
                <QrCode size={14} /> QR Studio
            </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-24">
          
          {/* --- DAILY REPEAT TAB --- */}
          {activeTab === 'daily' && (
              <div className="grid lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="space-y-4">
                      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 h-fit">
                          <div className="flex items-center gap-3 mb-4">
                              <div className="w-10 h-10 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center">
                                  <Heart size={20} className="daily-pulse" />
                              </div>
                              <div>
                                  <h3 className="font-black text-slate-800 uppercase tracking-tight">Daily Repeaters</h3>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">Patients with 2+ visits this week</p>
                              </div>
                          </div>
                          
                          <div className="space-y-2 max-h-[400px] overflow-y-auto no-scrollbar pr-1">
                              {repeatCustomers.length === 0 ? (
                                  <div className="text-center py-10 text-slate-300">
                                      <History size={40} className="mx-auto mb-2 opacity-20" />
                                      <p className="text-[10px] font-black uppercase">No repeaters detected yet</p>
                                  </div>
                              ) : (
                                  repeatCustomers.map(({customer, frequency}) => (
                                      <div key={customer.id} 
                                           onClick={() => handleGenerateDaily(customer, frequency)}
                                           className={`flex items-center justify-between p-4 rounded-[1.5rem] border transition-all cursor-pointer group ${selectedDaily?.id === customer.id ? 'bg-teal-50 border-teal-200' : 'bg-slate-50 border-slate-100 hover:border-teal-200'}`}>
                                          <div className="flex items-center gap-3">
                                              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center font-black text-teal-700 shadow-sm border border-slate-100">{customer.name.charAt(0)}</div>
                                              <div>
                                                  <p className="font-bold text-slate-800 text-sm">{customer.name}</p>
                                                  <div className="flex items-center gap-2">
                                                      <span className="text-[9px] font-black bg-teal-600 text-white px-1.5 py-0.5 rounded uppercase tracking-tighter">{frequency} VISITS</span>
                                                      <span className="text-[9px] text-slate-400 font-bold">{customer.phoneNumber}</span>
                                                  </div>
                                              </div>
                                          </div>
                                          <Sparkles size={16} className={`text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity ${selectedDaily?.id === customer.id ? 'opacity-100' : ''}`} />
                                      </div>
                                  ))
                              )}
                          </div>
                      </div>
                  </div>

                  <div className="space-y-4">
                      <div className="bg-slate-900 text-white p-6 rounded-[2.5rem] shadow-xl h-fit flex flex-col">
                          <h3 className="font-black text-xs uppercase tracking-[0.2em] mb-4 text-teal-400">Extension: Offer Suggestion</h3>
                          <div className="bg-white/10 rounded-2xl p-4 min-h-[150px] mb-4 relative">
                              {dailyLoading ? (
                                  <div className="absolute inset-0 flex items-center justify-center text-teal-400 gap-2 font-black text-[10px] uppercase">
                                      <Loader2 size={16} className="animate-spin"/> Crafting Personal Offer...
                                  </div>
                              ) : dailyMsg ? (
                                  <textarea 
                                      value={dailyMsg}
                                      onChange={(e) => setDailyMsg(e.target.value)}
                                      className="w-full h-full bg-transparent border-none outline-none resize-none text-sm font-bold text-white placeholder:text-white/20 leading-relaxed"
                                  />
                              ) : (
                                  <div className="flex flex-col items-center justify-center h-full text-white/30 text-center space-y-3">
                                      <Zap size={32} className="opacity-20" />
                                      <p className="text-[10px] font-black uppercase leading-tight">Select a repeat patient to<br/>generate a unique reward</p>
                                  </div>
                              )}
                          </div>
                          <div className="flex gap-2">
                              <button 
                                onClick={() => { navigator.clipboard.writeText(dailyMsg); alert("Offer Copied!"); }}
                                disabled={!dailyMsg}
                                className="flex-1 py-4 bg-white/10 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-white/20 transition-all disabled:opacity-30"
                              >
                                  Copy
                              </button>
                              <button 
                                onClick={() => selectedDaily && sendWhatsApp(selectedDaily.phoneNumber, dailyMsg)}
                                disabled={!dailyMsg}
                                className="flex-[2] py-4 bg-teal-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-teal-400 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-30"
                              >
                                  <Send size={14}/> Send Daily Reward
                              </button>
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {/* --- WIN BACK TAB --- */}
          {activeTab === 'winback' && (
              <div className="grid lg:grid-cols-2 gap-6 animate-in fade-in duration-500">
                   <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col h-[500px]">
                       <h3 className="font-black text-slate-800 uppercase tracking-tight mb-4">Patient Win-Back</h3>
                       <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 pr-1">
                           {inactiveCustomers.map(({c, days}) => (
                               <div key={c.id} onClick={() => handleGenerateWinBack(c, days)} className={`p-4 rounded-2xl border transition-all cursor-pointer ${targetCustomer?.id === c.id ? 'bg-orange-50 border-orange-200' : 'bg-slate-50 border-slate-100 hover:border-orange-200'}`}>
                                   <p className="font-bold text-slate-800 text-sm">{c.name}</p>
                                   <p className="text-[10px] text-orange-600 font-black uppercase">{days} days inactive</p>
                               </div>
                           ))}
                       </div>
                   </div>
                   <div className="bg-slate-900 text-white p-6 rounded-[2.5rem] shadow-xl h-fit">
                       <h3 className="font-black text-xs uppercase tracking-widest mb-4 text-orange-400">AI Win-Back Compose</h3>
                       <div className="bg-white/10 rounded-2xl p-4 min-h-[200px] mb-4">
                           {loadingMsg ? <Loader2 className="animate-spin text-orange-400 mx-auto mt-20"/> : (
                               <textarea value={winBackMsg} onChange={e => setWinBackMsg(e.target.value)} className="w-full h-full bg-transparent border-none outline-none resize-none text-sm font-bold text-white leading-relaxed" placeholder="Select patient..."/>
                           )}
                       </div>
                       <button onClick={() => targetCustomer && sendWhatsApp(targetCustomer.phoneNumber, winBackMsg)} disabled={!winBackMsg} className="w-full py-4 bg-orange-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-orange-500 transition-all flex items-center justify-center gap-2">
                           <Send size={14}/> Reach Out
                       </button>
                   </div>
              </div>
          )}

          {/* --- CATALOG TAB --- */}
          {activeTab === 'catalog' && (
              <div className="grid lg:grid-cols-2 gap-6 animate-in fade-in duration-500">
                  <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 h-[500px] flex flex-col">
                      <h3 className="font-black text-slate-800 uppercase tracking-tight mb-4">Select Items</h3>
                      <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
                          {products.map(p => (
                              <div key={p.id} onClick={() => {
                                  const s = new Set(selectedProducts);
                                  s.has(p.id) ? s.delete(p.id) : s.add(p.id);
                                  setSelectedProducts(s);
                              }} className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer ${selectedProducts.has(p.id) ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-slate-100'}`}>
                                  <div><p className="font-bold text-slate-800 text-sm">{p.name}</p><p className="text-[10px] text-slate-400 font-bold uppercase">{settings.currencySymbol}{p.price}</p></div>
                                  {selectedProducts.has(p.id) ? <CheckSquare size={18} className="text-blue-600"/> : <Square size={18} className="text-slate-300"/>}
                              </div>
                          ))}
                      </div>
                      <button onClick={() => {
                          let text = `🛍️ *${settings.shopName} Offer Catalog*\n\n`;
                          products.filter(p => selectedProducts.has(p.id)).forEach((p,i) => text += `${i+1}. *${p.name}*: ${settings.currencySymbol}${p.price}\n`);
                          setCatalogText(text + `\nReply to book!`);
                      }} className="mt-4 w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg">Generate Text</button>
                  </div>
                  <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 h-fit">
                      <h3 className="font-black text-slate-800 uppercase tracking-tight mb-4">Catalog Message</h3>
                      <textarea value={catalogText} onChange={e => setCatalogText(e.target.value)} className="w-full h-64 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold text-slate-700 outline-none" />
                      <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(catalogText)}`, '_blank')} className="w-full mt-4 py-4 bg-green-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center justify-center gap-2">
                          <Share2 size={14}/> Share Catalog
                      </button>
                  </div>
              </div>
          )}

          {/* --- QR TAB --- */}
          {activeTab === 'qr' && (
              <div className="max-w-md mx-auto animate-in zoom-in duration-300 space-y-6 text-center">
                  <div className="bg-white p-8 rounded-[3rem] shadow-2xl border border-slate-100 inline-block">
                      <canvas ref={canvasRef} className="mx-auto" />
                      <p className="mt-4 font-black text-slate-800 uppercase tracking-[0.2em]">{qrTitle}</p>
                  </div>
                  <div className="space-y-4">
                      <input value={qrTitle} onChange={e => setQrTitle(e.target.value)} className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-bold text-center" placeholder="QR Label"/>
                      <div className="flex gap-2">
                          <button onClick={() => { setQrValue(`https://wa.me/${settings.shopPhone}`); setQrTitle("WhatsApp Chat"); }} className="flex-1 py-3 bg-green-100 text-green-700 rounded-xl font-black text-[9px] uppercase tracking-widest">Chat</button>
                          <button onClick={() => { setQrValue(`upi://pay?pa=${settings.upiId}&pn=${settings.shopName}`); setQrTitle("Scan to Pay"); }} className="flex-1 py-3 bg-purple-100 text-purple-700 rounded-xl font-black text-[9px] uppercase tracking-widest">UPI Pay</button>
                      </div>
                      <button onClick={() => {
                          const link = document.createElement('a');
                          link.download = `QR_${qrTitle}.png`;
                          link.href = canvasRef.current!.toDataURL();
                          link.click();
                      }} className="w-full py-5 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl">Download PNG</button>
                  </div>
              </div>
          )}

      </div>
    </div>
  );
};
