
import React, { useState, useMemo } from 'react';
import { Customer, OfferSuggestion, AppSettings } from '../types';
import { generateOfferSuggestions, generateGeneralOfferSuggestions } from '../services/geminiService';
import { Sparkles, Send, Copy, Gift, History, Loader2, Users, CheckCircle, Circle, MessageSquare, Search, User, ChevronDown, X, Check, Briefcase, Zap, Heart, ArrowRight, ArrowLeft, Filter, MessageSquareQuote, ShieldPlus, Activity, Database } from 'lucide-react';

interface Props {
  customers: Customer[];
  settings: AppSettings;
}

type TabMode = 'single' | 'bulk';
type ToneMode = 'Professional' | 'Witty';
type BulkStep = 'recipients' | 'compose' | 'send';

export const OfferGenerator: React.FC<Props> = ({ customers, settings }) => {
  const [activeTab, setActiveTab] = useState<TabMode>('single');
  const [tone, setTone] = useState<ToneMode>('Professional');
  
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [offers, setOffers] = useState<OfferSuggestion[]>([]);
  const [singleLoading, setSingleLoading] = useState(false);
  const [customMessage, setCustomMessage] = useState('');

  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  const [bulkSelection, setBulkSelection] = useState<Set<string>>(new Set());
  const [bulkTopic, setBulkTopic] = useState('');
  const [bulkOptions, setBulkOptions] = useState<string[]>([]);
  const [finalBulkMessage, setFinalBulkMessage] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  
  const [mobileBulkStep, setMobileBulkStep] = useState<BulkStep>('recipients');

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

  const filteredCustomers = useMemo(() => {
    const term = customerSearchTerm.toLowerCase();
    return customers.filter(c => c.name.toLowerCase().includes(term) || c.phoneNumber.includes(term));
  }, [customers, customerSearchTerm]);

  const handleCustomerSelect = (c: Customer) => {
    setSelectedCustomerId(c.id);
    setCustomerSearchTerm(c.name);
    setShowCustomerDropdown(false);
    setOffers([]);
    setCustomMessage('');
  };

  const handleGenerateSingle = async () => {
    if (!selectedCustomer) return;
    setSingleLoading(true);
    setOffers([]); 
    try {
        const suggestions = await generateOfferSuggestions(selectedCustomer, tone);
        setOffers(suggestions);
    } catch (err: any) {
        setOffers([{ title: "Error", message: "Failed to connect to AI.", type: 'other' }]);
    } finally {
        setSingleLoading(false);
    }
  };

  const sendToWhatsApp = (phone: string, message: string) => {
    window.open(`https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const toggleCustomerSelection = (id: string) => {
    const newSet = new Set(bulkSelection);
    if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
    setBulkSelection(newSet);
  };

  const selectFrequentVisitors = () => {
      const frequent = customers.filter(c => c.purchases.length >= 3);
      if (frequent.length === 0) return alert("No frequent patients found.");
      setBulkSelection(new Set(frequent.map(c => c.id)));
  };

  const handleGenerateBulk = async () => {
    if (!bulkTopic) return;
    setBulkLoading(true);
    setBulkOptions([]);
    try {
        const suggestions = await generateGeneralOfferSuggestions(bulkTopic, tone);
        setBulkOptions(suggestions);
    } catch (err: any) {
        setBulkOptions(["Failed to generate."]);
    } finally {
        setBulkLoading(false);
    }
  };

  const getBadgeStyles = (type: string) => {
      switch(type) {
          case 'promotion': return 'bg-amber-600 text-white';
          case 'care': return 'bg-indigo-600 text-white';
          case 'reminder': return 'bg-teal-600 text-white';
          default: return 'bg-slate-100 text-slate-600';
      }
  };

  return (
    <div className="flex flex-col h-auto space-y-4 pb-24 md:pb-0 no-scrollbar">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between sticky top-0 z-30 bg-slate-50/95 backdrop-blur-sm py-2 border-b border-gray-200">
            <div>
                <h2 className="text-xl md:text-2xl font-bold text-gray-800 flex items-center gap-2"><MessageSquareQuote className="text-teal-600" /> Smart Engagement</h2>
                <p className="text-xs text-gray-500 hidden md:block">Analyze history to generate personalized medical nudges.</p>
            </div>
            <div className="flex gap-2 w-full md:w-auto overflow-x-auto no-scrollbar pb-1 md:pb-0">
                <div className="flex bg-white rounded-lg border border-gray-200 p-1 shrink-0">
                    <button onClick={() => setActiveTab('single')} className={`px-4 py-2 rounded-md text-sm font-bold ${activeTab === 'single' ? 'bg-teal-50 text-teal-700 shadow-sm' : 'text-gray-500'}`}>Patient Analysis</button>
                    <button onClick={() => setActiveTab('bulk')} className={`px-4 py-2 rounded-md text-sm font-bold ${activeTab === 'bulk' ? 'bg-teal-50 text-teal-700 shadow-sm' : 'text-gray-500'}`}>Bulk Campaign</button>
                </div>
                <div className="flex bg-white rounded-lg border border-gray-200 p-1 shrink-0">
                    <button onClick={() => setTone('Professional')} className={`px-3 py-2 rounded-md text-xs font-bold ${tone === 'Professional' ? 'bg-gray-100 text-gray-900' : 'text-gray-500'}`} title="Clinical Tone"><ShieldPlus size={16}/></button>
                    <button onClick={() => setTone('Witty')} className={`px-3 py-2 rounded-md text-xs font-bold ${tone === 'Witty' ? 'bg-yellow-100 text-yellow-700' : 'text-gray-500'}`} title="Warm Tone"><Sparkles size={16}/></button>
                </div>
            </div>
        </div>

        {activeTab === 'single' && (
            <div className="flex flex-col md:grid md:grid-cols-2 gap-6 h-auto no-scrollbar animate-in slide-in-from-bottom-2">
                <div className="space-y-4 h-fit">
                    <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 relative z-20">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Patient History Analysis</label>
                        <div className="relative z-40">
                             <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                             <input type="text" value={customerSearchTerm} onChange={(e) => { setCustomerSearchTerm(e.target.value); setShowCustomerDropdown(true); }} onFocus={() => setShowCustomerDropdown(true)} placeholder="Search patient..." className="w-full pl-12 pr-4 py-4 border border-slate-100 bg-slate-50 rounded-2xl focus:ring-4 focus:ring-teal-50 outline-none transition-all text-sm font-bold" />
                             {showCustomerDropdown && (
                                <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-60 overflow-y-auto mt-2 z-50 p-2">
                                    {filteredCustomers.map(c => (
                                        <div key={c.id} onClick={() => handleCustomerSelect(c)} className="p-3 hover:bg-teal-50 rounded-xl cursor-pointer border-b border-slate-50 last:border-0 flex justify-between items-center group transition-colors">
                                            <div><p className="font-bold text-gray-800 text-sm group-hover:text-teal-700">{c.name}</p><p className="text-[10px] text-gray-500">{c.phoneNumber}</p></div>
                                            <ArrowRight size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
                                        </div>
                                    ))}
                                </div>
                             )}
                        </div>
                        {selectedCustomerId && (
                            <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center"><Activity size={16}/></div>
                                    <div><p className="text-[10px] font-black text-slate-800 uppercase">Scanner Active</p><p className="text-[8px] text-slate-400 font-bold uppercase">{selectedCustomer?.purchases.length || 0} visits found</p></div>
                                </div>
                                <button onClick={handleGenerateSingle} disabled={singleLoading} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-200">
                                    {singleLoading ? <Loader2 className="animate-spin" size={14}/> : <Database size={14}/>} 
                                    Analyze History
                                </button>
                            </div>
                        )}
                    </div>
                    <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 h-fit">
                        <h3 className="font-black text-[10px] text-slate-400 uppercase tracking-widest mb-4 ml-1">Quick Custom Message</h3>
                        <textarea value={customMessage} onChange={(e) => setCustomMessage(e.target.value)} placeholder="Type care instructions or manual offer..." className="w-full h-32 p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm resize-none mb-4" />
                        <button disabled={!selectedCustomerId || !customMessage} onClick={() => selectedCustomer && sendToWhatsApp(selectedCustomer.phoneNumber, customMessage)} className="w-full bg-green-500 text-white py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-30 shadow-lg shadow-green-100 active:scale-95 transition-all text-xs">
                            <Send size={16} /> Send WhatsApp
                        </button>
                    </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-200 h-fit md:h-full md:overflow-y-auto custom-scrollbar no-scrollbar flex flex-col min-h-[500px]">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-black text-[10px] text-slate-400 uppercase tracking-widest flex items-center gap-2"><Sparkles className="text-teal-600" size={14}/> Analysis Results</h3>
                        {offers.length > 0 && <span className="bg-teal-100 text-teal-700 text-[8px] font-black px-2 py-0.5 rounded-full">AI OPTIMIZED</span>}
                    </div>
                    
                    {offers.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-20 text-slate-300">
                            <History size={48} className="mb-4 opacity-10"/>
                            <p className="text-[10px] font-black uppercase max-w-[200px] leading-relaxed">AI will scan history to suggest medical advice & promotions</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {offers.map((offer, idx) => (
                                <div key={idx} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 transition-all hover:shadow-md group">
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex items-center gap-2">
                                            <span className={`px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${getBadgeStyles(offer.type)}`}>
                                                {offer.type}
                                            </span>
                                            {offer.type === 'promotion' && <div className="text-amber-500"><Zap size={12} fill="currentColor"/></div>}
                                            {offer.type === 'care' && <div className="text-indigo-500"><Heart size={12} fill="currentColor"/></div>}
                                        </div>
                                        <button onClick={() => { navigator.clipboard.writeText(offer.message); alert("Copied!"); }} className="text-slate-300 hover:text-slate-600 p-1"><Copy size={16} /></button>
                                    </div>
                                    <h4 className="font-black text-slate-800 text-sm mb-2">{offer.title}</h4>
                                    <p className="text-slate-600 text-xs whitespace-pre-wrap leading-relaxed mb-4 font-medium italic">"{offer.message}"</p>
                                    <button onClick={() => selectedCustomer && sendToWhatsApp(selectedCustomer.phoneNumber, offer.message)} className="w-full bg-slate-100 text-slate-700 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-200 transition-all active:scale-[0.98]">
                                        <Send size={14} /> Send via WhatsApp
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        )}
        
        {activeTab === 'bulk' && (
            <div className="flex flex-col md:grid md:grid-cols-12 gap-6 h-auto md:h-full min-h-0 no-scrollbar animate-in slide-in-from-bottom-2">
                <div className={`md:col-span-4 bg-white rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col h-fit md:h-full overflow-hidden`}>
                    <div className="p-5 border-b border-gray-50 bg-slate-50 flex justify-between items-center">
                        <h3 className="font-black text-xs text-slate-800 uppercase tracking-widest flex items-center gap-2"><Users size={18}/> Audience</h3>
                        <div className="flex gap-2"><button onClick={selectFrequentVisitors} className="text-[9px] bg-blue-100 text-blue-700 px-2 py-1 rounded-lg font-black uppercase">Frequent (3+)</button></div>
                    </div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-3 max-h-60 md:max-h-full no-scrollbar">
                        {customers.map(c => (
                            <div key={c.id} onClick={() => toggleCustomerSelection(c.id)} className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer mb-1 transition-colors ${bulkSelection.has(c.id) ? 'bg-teal-50 border border-teal-100' : 'hover:bg-slate-50'}`}>
                                <div><p className="font-bold text-gray-800 text-xs">{c.name}</p><p className="text-[10px] text-gray-500">{c.phoneNumber}</p></div>
                                <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all ${bulkSelection.has(c.id) ? 'bg-teal-600 border-teal-600' : 'border-slate-200'}`}>{bulkSelection.has(c.id) && <Check size={12} className="text-white"/>}</div>
                            </div>
                        ))}
                    </div>
                </div>
                <div className={`md:col-span-8 flex flex-col gap-4 h-fit md:h-full`}>
                    <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100">
                        <h3 className="font-black text-xs text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2"><Sparkles className="text-purple-600"/> Campaign Topic</h3>
                        <input value={bulkTopic} onChange={e => setBulkTopic(e.target.value)} placeholder="e.g. Dental Hygiene Week / New Hydration Pack..." className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-purple-50 font-bold text-sm mb-3" />
                        <button onClick={handleGenerateBulk} disabled={!bulkTopic || bulkLoading} className="w-full bg-purple-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-purple-100 hover:bg-purple-700 transition-all text-xs">
                            {bulkLoading ? <Loader2 className="animate-spin" size={16}/> : <Zap size={16}/>} Generate Broadcast Ideas
                        </button>
                    </div>
                    <div className="flex-1 md:overflow-y-auto space-y-4 pb-24 md:pb-4 no-scrollbar h-auto">
                        {bulkOptions.map((opt, idx) => (
                             <div key={idx} onClick={() => setFinalBulkMessage(String(opt))} className={`bg-white p-5 rounded-3xl border-2 transition-all cursor-pointer hover:shadow-md ${finalBulkMessage === opt ? 'border-purple-600 bg-purple-50/30' : 'border-slate-50'}`}>
                                 <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-medium">"{opt}"</p>
                             </div>
                        ))}
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};
