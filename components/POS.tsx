
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Customer, Product, AppSettings, Purchase, Prescription } from '../types';
import * as StorageService from '../services/storageService';
import { printInvoice } from '../services/invoiceService';
import { ShoppingCart, Search, Plus, Minus, Trash2, User, Check, Tag, X, ChevronDown, Printer, Wallet, Store, List, QrCode, Stethoscope, Pill, UserPlus, Calendar, Mic, StopCircle, ClipboardList, Activity, Info, Zap } from 'lucide-react';

declare const QRious: any;

interface Props {
  customers: Customer[];
  products: Product[];
  onUpdate: () => void;
  settings: AppSettings;
}

interface CartItem extends Product {
  quantity: number;
}

export const POS: React.FC<Props> = ({ customers, products, onUpdate, settings }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [mobileTab, setMobileTab] = useState<'products' | 'cart'>('products');
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  const [discountValue, setDiscountValue] = useState<string>('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('fixed');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [amountPaidInput, setAmountPaidInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'online'>('cash');
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const [completedPurchase, setCompletedPurchase] = useState<{purchase: Purchase, customer: Customer} | null>(null);

  const selectedCustomer = useMemo(() => customers.find(c => c.id === selectedCustomerId), [customers, selectedCustomerId]);
  
  // Detect clinical data from Purchases OR Prescriptions
  const handoverData = useMemo(() => {
    if (!selectedCustomer) return null;
    
    // 1. Check Purchases for clinical notes (Visits)
    const sortedPurchases = [...selectedCustomer.purchases].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const latestPurchase = sortedPurchases.find(p => p.diagnosis || p.advice || p.complaints);
    
    // 2. Check Prescriptions vault
    const sortedRx = [...(selectedCustomer.prescriptions || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const latestRx = sortedRx[0];

    const pDate = latestPurchase ? new Date(latestPurchase.date).getTime() : 0;
    const rDate = latestRx ? new Date(latestRx.date).getTime() : 0;

    if (pDate >= rDate && latestPurchase) {
        return {
            date: latestPurchase.date,
            diagnosis: latestPurchase.diagnosis || 'Clinical Visit',
            advice: latestPurchase.advice || (latestRx?.date === latestPurchase.date ? latestRx.medicines : null)
        };
    } else if (latestRx) {
        return {
            date: latestRx.date,
            diagnosis: 'Prescription Entry',
            advice: latestRx.medicines
        };
    }
    return null;
  }, [selectedCustomer]);

  const isNoteFresh = useMemo(() => {
      if (!handoverData) return false;
      const noteDate = new Date(handoverData.date).toISOString().split('T')[0];
      const today = new Date().toISOString().split('T')[0];
      return noteDate === today;
  }, [handoverData]);

  useEffect(() => {
      setCart(prevCart => prevCart.filter(item => products.some(p => p.id === item.id)));
  }, [products]);

  useEffect(() => {
      if (showPaymentModal && paymentMethod === 'online' && qrCanvasRef.current) {
          const subTotalVal = cart.reduce((acc, item) => acc + ((item.price || 0) * (item.quantity || 0)), 0);
          const val = parseFloat(discountValue) || 0;
          let disc = 0;
          if (val > 0) disc = discountType === 'fixed' ? Math.min(val, subTotalVal) : Math.min(subTotalVal * (val / 100), subTotalVal);
          const finalTotal = Math.round(subTotalVal - disc);
          
          if (settings.upiId && typeof QRious !== 'undefined' && finalTotal > 0) {
              const upiUrl = `upi://pay?pa=${settings.upiId}&pn=${encodeURIComponent(settings.shopName)}&am=${finalTotal}&cu=INR`;
              try {
                  new QRious({ element: qrCanvasRef.current, value: upiUrl, size: 200, level: 'H' });
              } catch(e) {
                  console.error("QR Generation Failed", e);
              }
          }
      }
  }, [showPaymentModal, paymentMethod, cart, discountValue, discountType, settings]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const subtotal = cart.reduce((acc, item) => acc + ((item.price || 0) * (item.quantity || 0)), 0);
  const discountAmount = useMemo(() => {
      const val = parseFloat(discountValue) || 0;
      if (val <= 0) return 0;
      return discountType === 'fixed' ? Math.min(val, subtotal) : Math.min(subtotal * (val / 100), subtotal);
  }, [discountValue, discountType, subtotal]);
  const total = Math.max(0, subtotal - discountAmount);

  const finalizeCheckout = async () => {
    const paid = parseFloat(amountPaidInput) || 0;
    const due = Math.max(0, total - paid);
    
    const purchase: Purchase = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        items: cart.map(c => ({ 
            name: c.name, 
            price: Number(c.price) || 0, 
            quantity: Number(c.quantity) || 0, 
            productId: c.id, 
            costPrice: c.costPrice ? Number(c.costPrice) : undefined 
        })),
        subtotal: Number(subtotal) || 0,
        discount: discountAmount > 0 ? Number(discountAmount) : undefined,
        discountType: discountAmount > 0 ? discountType : undefined,
        totalAmount: Number(total) || 0,
        summary: `Pharmacy: ${cart.length} items`,
        amountPaid: Number(paid) || 0,
        amountDue: Number(due) || 0,
        paymentStatus: due > 0 ? (paid > 0 ? 'partial' : 'credit') : 'paid',
        paymentMethod
    };
    
    for (const item of cart) {
        await StorageService.updateStock(item.id, -(item.quantity || 0));
    }
    
    await StorageService.addPurchaseToCustomer(selectedCustomerId, purchase);
    if (selectedCustomer) {
        await StorageService.updateLoyaltyPoints(selectedCustomerId, (selectedCustomer.loyaltyPoints || 0) + Math.floor(paid / 100));
        setCompletedPurchase({ purchase, customer: { ...selectedCustomer, totalDebt: (selectedCustomer.totalDebt || 0) + due } });
    }
    onUpdate(); setCart([]); setDiscountValue(''); setShowPaymentModal(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] gap-4">
      <div className="lg:hidden flex bg-white p-1 rounded-xl border border-gray-200 shrink-0 shadow-sm">
         <button onClick={() => setMobileTab('products')} className={`flex-1 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all ${mobileTab === 'products' ? 'bg-teal-900 text-white' : 'text-gray-500'}`}><List size={16} /> Meds</button>
         <button onClick={() => setMobileTab('cart')} className={`flex-1 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all relative ${mobileTab === 'cart' ? 'bg-teal-900 text-white' : 'text-gray-500'}`}><ShoppingCart size={16} /> Bill {cart.length > 0 && <span className="bg-green-500 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center absolute -top-1 -right-1">{cart.length}</span>}</button>
      </div>

      <div className="flex flex-col lg:flex-row h-full gap-4 overflow-hidden relative">
        <div className={`flex-1 flex flex-col gap-4 overflow-hidden ${mobileTab === 'cart' ? 'hidden lg:flex' : 'flex'}`}>
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col gap-3 shrink-0">
                <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} /><input type="text" placeholder="Search medicine..." className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-teal-500" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} /></div>
                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                    {['All', ...Array.from(new Set(products.map(p => p.category)))].map(c => <button key={c} onClick={() => setCategoryFilter(c)} className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${categoryFilter === c ? 'bg-teal-100 text-teal-700 border-teal-200' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>{c}</button>)}
                </div>
            </div>
            <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 pb-20">
                    {products.filter(p => (searchTerm === '' || p.name.toLowerCase().includes(searchTerm.toLowerCase())) && (categoryFilter === 'All' || p.category === categoryFilter)).map(p => (
                        <div key={p.id} onClick={() => addToCart(p)} className="bg-white p-3 rounded-xl border border-gray-200 cursor-pointer hover:border-teal-400 hover:shadow-md transition-all active:scale-95 flex flex-col justify-between h-full group">
                            <div><span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full truncate mb-2 block w-fit">{p.category}</span><h3 className="font-semibold text-gray-800 text-sm line-clamp-2 leading-tight">{p.name}</h3></div>
                            <div className="mt-2 pt-2 border-t border-gray-50 flex justify-between items-end"><p className="font-bold text-gray-900">{settings.currencySymbol}{(p.price || 0).toFixed(2)}</p><div className="w-6 h-6 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center group-hover:bg-teal-600 group-hover:text-white transition-colors"><Plus size={12} /></div></div>
                        </div>
                    ))}
                </div>
            </div>
        </div>

        <div className={`w-full lg:w-96 bg-white rounded-2xl shadow-lg border border-gray-200 flex flex-col h-full overflow-hidden ${mobileTab === 'products' ? 'hidden lg:flex' : 'flex'}`}>
            <div className="p-4 border-b border-gray-100 bg-teal-900 text-white flex items-center gap-2 shrink-0"><ShoppingCart size={20}/><h2 className="font-bold">Pharmacy Bill</h2></div>
            <div className="p-4 border-b border-gray-100 relative z-30 shrink-0">
                <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input type="text" value={customerSearchTerm} onChange={(e) => { setCustomerSearchTerm(e.target.value); setShowCustomerDropdown(true); if (selectedCustomerId) setSelectedCustomerId(''); }} onFocus={() => setShowCustomerDropdown(true)} placeholder="Search Patient..." className={`w-full pl-9 pr-8 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-teal-500 ${selectedCustomerId ? 'border-teal-500 bg-teal-50 font-bold' : 'border-gray-200'}`} />
                    {showCustomerDropdown && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-2xl max-h-60 overflow-y-auto mt-1 z-50 p-1">
                            {customers.filter(c => c.name.toLowerCase().includes(customerSearchTerm.toLowerCase())).map(c => <div key={c.id} onClick={() => { setSelectedCustomerId(c.id); setCustomerSearchTerm(c.name); setShowCustomerDropdown(false); }} className="p-3 hover:bg-teal-50 rounded-lg cursor-pointer border-b border-gray-50 last:border-0 flex justify-between"><div><p className="font-bold text-sm text-slate-800">{c.name}</p><p className="text-[10px] text-gray-500">{c.phoneNumber}</p></div>{selectedCustomerId === c.id && <Check size={14} className="text-teal-600"/>}</div>)}
                        </div>
                    )}
                </div>
            </div>

            {selectedCustomerId && (
                <div className={`p-4 border-b animate-in fade-in duration-300 ${isNoteFresh ? 'bg-amber-50 border-amber-100' : 'bg-blue-50/50 border-blue-100'}`}>
                    <div className="flex items-center justify-between mb-2">
                        <div className={`flex items-center gap-2 font-black text-[10px] uppercase ${isNoteFresh ? 'text-amber-700' : 'text-blue-800'}`}>
                            <ClipboardList size={14}/> Handover Instructions
                        </div>
                        {isNoteFresh && <span className="bg-amber-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse"><Zap size={8} fill="white"/> FRESH VISIT</span>}
                    </div>
                    {handoverData ? (
                        <div className="space-y-2">
                            {handoverData.diagnosis && (
                                <div className="text-[11px] text-slate-900 bg-white/80 p-2 rounded-lg border border-slate-200 leading-relaxed shadow-sm">
                                    <span className="font-black text-slate-500 block mb-0.5 uppercase text-[9px]">Case / Diagnosis:</span>
                                    {handoverData.diagnosis}
                                </div>
                            )}
                            {handoverData.advice && (
                                <div className={`text-[11px] font-bold p-2 rounded-lg border leading-relaxed ${isNoteFresh ? 'bg-amber-100 border-amber-200 text-amber-900' : 'bg-blue-100 border-blue-200 text-blue-900'}`}>
                                    <span className="font-black opacity-50 block mb-0.5 uppercase text-[9px]">Meds & Advice:</span>
                                    {handoverData.advice}
                                </div>
                            )}
                            <p className="text-[8px] text-slate-400 font-black italic text-right uppercase tracking-tighter">Updated: {new Date(handoverData.date).toLocaleString()}</p>
                        </div>
                    ) : <p className="text-xs text-gray-400 italic py-2">No clinical records found for this patient.</p>}
                </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {cart.length === 0 ? <div className="h-full flex flex-col items-center justify-center text-gray-300"><Pill size={48} className="mb-2 opacity-50"/><p className="text-[10px] font-black uppercase tracking-widest text-center">Add medication<br/>to start billing</p></div> : cart.map(item => (
                    <div key={item.id} className="flex justify-between items-center"><div className="flex-1"><p className="font-bold text-sm text-gray-800 line-clamp-1">{item.name}</p><p className="text-[10px] text-gray-500 font-medium">{settings.currencySymbol}{(item.price || 0).toFixed(2)} x {item.quantity}</p></div>
                    <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-1"><button onClick={() => { setCart(prev => prev.map(i => i.id === item.id ? {...i, quantity: Math.max(1, (i.quantity || 1) - 1)} : i)) }} className="p-1 bg-white border border-gray-200 rounded text-slate-500 hover:text-slate-900 transition-colors"><Minus size={12}/></button><span className="text-xs font-black w-5 text-center">{item.quantity}</span><button onClick={() => { setCart(prev => prev.map(i => i.id === item.id ? {...i, quantity: (i.quantity || 1) + 1} : i)) }} className="p-1 bg-white border border-gray-200 rounded text-slate-500 hover:text-slate-900 transition-colors"><Plus size={12}/></button></div>
                    <button onClick={() => setCart(prev => prev.filter(i => i.id !== item.id))} className="ml-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16}/></button></div>
                ))}
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 shrink-0">
                <div className="flex justify-between items-center mb-4 font-black"><span className="text-gray-500 uppercase text-[10px] tracking-widest">Payable Amount</span><span className="text-2xl text-slate-900">{settings.currencySymbol}{total.toFixed(2)}</span></div>
                <button onClick={() => selectedCustomerId ? setShowPaymentModal(true) : alert("Select patient")} disabled={cart.length === 0} className="w-full bg-teal-900 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl disabled:opacity-30"><Check size={20} /> Checkout & Record</button>
            </div>
        </div>
      </div>

      {showPaymentModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
              <div className="bg-white rounded-[2.5rem] w-full max-w-sm p-8 animate-in zoom-in duration-200 relative shadow-2xl">
                  <button onClick={() => setShowPaymentModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-slate-600 transition-colors"><X size={24}/></button>
                  <h3 className="text-xl font-black text-slate-800 mb-6 uppercase tracking-tighter">Finalize Payment</h3>
                  <div className="flex bg-slate-100 p-1 rounded-2xl mb-6"><button onClick={() => setPaymentMethod('cash')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${paymentMethod === 'cash' ? 'bg-white shadow-md text-slate-900' : 'text-slate-400'}`}>Cash</button><button onClick={() => setPaymentMethod('online')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${paymentMethod === 'online' ? 'bg-white shadow-md text-purple-600' : 'text-slate-400'}`}>Online</button></div>
                  <div className="mb-6">
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Payment Received</label>
                      <input type="number" value={amountPaidInput} onChange={e => setAmountPaidInput(e.target.value)} className="w-full p-4 bg-slate-50 border-0 rounded-2xl text-2xl font-black text-center focus:ring-4 focus:ring-teal-50 outline-none" placeholder="0.00" />
                  </div>
                  
                  {paymentMethod === 'online' && settings.upiId && (
                      <div className="mb-6 flex flex-col items-center animate-in slide-in-from-top-4">
                          <div className="bg-white p-4 rounded-3xl shadow-xl border border-slate-100">
                             <canvas ref={qrCanvasRef} />
                          </div>
                          <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mt-4">Scan for {settings.currencySymbol}{total.toFixed(2)}</p>
                      </div>
                  )}

                  <button onClick={finalizeCheckout} className="w-full bg-slate-900 text-white py-5 rounded-[2rem] font-black uppercase tracking-[0.2em] text-[10px] shadow-2xl hover:bg-black transition-all active:scale-[0.98]">Save Transaction</button>
              </div>
          </div>
      )}

      {completedPurchase && (
        <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-[3rem] w-full max-w-sm p-10 text-center animate-in zoom-in duration-200 shadow-2xl">
                <div className="w-20 h-20 bg-green-100 text-green-600 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-inner">
                    <Check size={40} strokeWidth={3} />
                </div>
                <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-tighter">Sale Saved!</h3>
                <p className="text-xs text-slate-400 font-bold mb-8 uppercase tracking-widest">Handover Medicines to Patient</p>
                <div className="space-y-3"><button onClick={() => printInvoice(settings, completedPurchase.purchase, completedPurchase.customer)} className="w-full bg-blue-600 text-white py-4 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center justify-center gap-3 hover:bg-blue-700 transition-all"><Printer size={18} /> Print Record</button><button onClick={() => { setCompletedPurchase(null); setSelectedCustomerId(''); setCustomerSearchTerm(''); }} className="w-full bg-slate-100 text-slate-500 py-4 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all">Close Window</button></div>
            </div>
        </div>
      )}
    </div>
  );
};
