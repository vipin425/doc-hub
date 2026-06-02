
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Customer, AppSettings, ViewState, Purchase, Prescription } from '../types';
import * as StorageService from '../services/storageService';
import { refineClinicalNotes } from '../services/geminiService';
import { 
  User, Search, Stethoscope, Mic, Sparkles, Loader2, Save, 
  ArrowLeft, ClipboardList, Plus, History, Check, UserPlus
} from 'lucide-react';

interface Props {
  customers: Customer[];
  onUpdate: () => void;
  settings: AppSettings;
  onNavigate: (view: ViewState) => void;
}

export const ConsultationRoom: React.FC<Props> = ({ customers, onUpdate, settings, onNavigate }) => {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecording, setIsRecording] = useState<string | null>(null);
  const [isRefining, setIsRefining] = useState<string | null>(null);

  // Consultation State
  const [complaints, setComplaints] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [advice, setAdvice] = useState('');
  const [fee, setFee] = useState('0');
  const [isSaving, setIsSaving] = useState(false);

  const recognitionRef = useRef<any>(null);

  const filteredCustomers = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(term) || 
      c.phoneNumber.includes(term)
    );
  }, [customers, searchTerm]);

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

  const handleVoice = (field: string) => {
    if (isRecording === field) {
        if (recognitionRef.current) recognitionRef.current.stop();
        setIsRecording(null);
    } else {
        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SR) return alert("Browser does not support speech recognition.");
        const rec = new SR();
        rec.continuous = true;
        rec.onresult = (event: any) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) transcript += event.results[i][0].transcript;
            }
            if (field === 'complaints') setComplaints(prev => prev + ' ' + transcript);
            if (field === 'diagnosis') setDiagnosis(prev => prev + ' ' + transcript);
            if (field === 'advice') setAdvice(prev => prev + ' ' + transcript);
        };
        rec.start();
        recognitionRef.current = rec;
        setIsRecording(field);
    }
  };

  const handleRefine = async (field: 'complaints' | 'diagnosis' | 'advice') => {
      const text = field === 'complaints' ? complaints : field === 'diagnosis' ? diagnosis : advice;
      if (!text.trim()) return;
      setIsRefining(field);
      try {
          const refined = await refineClinicalNotes(text, field);
          if (field === 'complaints') setComplaints(refined);
          if (field === 'diagnosis') setDiagnosis(refined);
          if (field === 'advice') setAdvice(refined);
      } finally { setIsRefining(null); }
  };

  const handleSave = async () => {
    if (!selectedCustomerId) return;
    setIsSaving(true);
    
    const timestamp = new Date().toISOString();
    const purchaseId = crypto.randomUUID();
    const amount = parseFloat(fee) || 0;

    const record: Purchase = {
        id: purchaseId,
        date: timestamp,
        items: amount > 0 ? [{ name: 'Consultation Fee', price: amount, quantity: 1 }] : [],
        totalAmount: amount,
        amountDue: amount, // Hand over to Pharmacy for collection
        paymentStatus: 'credit',
        summary: `Consultation: ${diagnosis || 'Clinical Checkup'}`,
        complaints,
        diagnosis,
        advice
    };

    // Store consultation
    StorageService.addPurchaseToCustomer(selectedCustomerId, record);

    // Sync to Rx Vault
    if (advice.trim()) {
        const presc: Prescription = {
            id: purchaseId,
            date: timestamp,
            medicines: advice,
            notes: 'Recorded via Consultation Room'
        };
        const updated = { ...selectedCustomer!, prescriptions: [...(selectedCustomer!.prescriptions || []), presc] };
        StorageService.updateCustomer(updated);
    }

    onUpdate();
    setIsSaving(false);
    alert("Clinical Record Saved! Bill has been sent to Pharmacy Hub.");
    setSelectedCustomerId(null);
    setComplaints('');
    setDiagnosis('');
    setAdvice('');
    setFee('0');
  };

  if (!selectedCustomerId) {
    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex justify-between items-center">
                <div><h2 className="text-2xl font-black text-slate-800">Doctor's Room</h2><p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Select patient to start consultation</p></div>
                <button onClick={() => onNavigate(ViewState.CUSTOMERS)} className="bg-teal-50 text-teal-700 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"><UserPlus size={16}/> New Patient</button>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
                <Search className="text-slate-400" size={20}/>
                <input 
                    type="text" 
                    placeholder="Search by name or phone..." 
                    className="flex-1 outline-none text-sm font-medium"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="grid gap-3">
                {filteredCustomers.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl border border-slate-100">
                        <User className="mx-auto text-slate-200 mb-2" size={48}/>
                        <p className="text-slate-400 text-sm">No patients found.</p>
                    </div>
                ) : (
                    filteredCustomers.map(c => (
                        <div key={c.id} onClick={() => setSelectedCustomerId(c.id)} className="bg-white p-4 rounded-2xl border border-slate-100 hover:border-teal-500 hover:shadow-md transition-all cursor-pointer group flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-teal-50 text-teal-700 rounded-full flex items-center justify-center font-black text-xl group-hover:bg-teal-600 group-hover:text-white transition-colors">{c.name.charAt(0)}</div>
                                <div><h3 className="font-bold text-slate-800">{c.name}</h3><p className="text-xs text-slate-400">{c.phoneNumber} • {c.age || '--'} yrs</p></div>
                            </div>
                            <Stethoscope className="text-slate-200 group-hover:text-teal-600 transition-colors" size={20}/>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
  }

  return (
      <div className="max-w-3xl mx-auto space-y-6 h-full flex flex-col no-scrollbar">
          <div className="flex items-center justify-between shrink-0">
              <button onClick={() => setSelectedCustomerId(null)} className="flex items-center gap-2 text-slate-400 hover:text-teal-600 font-bold text-xs"><ArrowLeft size={16}/> Exit Room</button>
              <div className="text-right">
                  <h2 className="font-black text-slate-800">{selectedCustomer?.name}</h2>
                  <p className="text-[10px] text-teal-600 font-bold uppercase tracking-tighter">Consultation in progress</p>
              </div>
          </div>

          <div className="flex-1 bg-white rounded-t-[3rem] shadow-xl border border-teal-50 overflow-y-auto no-scrollbar p-6 space-y-8 pb-32">
              <div className="flex items-center gap-3 text-teal-700 font-black text-sm uppercase tracking-widest border-b border-teal-50 pb-4">
                  <ClipboardList size={18}/> Treatment Record
              </div>

              {[
                  { id: 'complaints', label: 'Patient Symptoms / Complaints', val: complaints, set: setComplaints, icon: User },
                  { id: 'diagnosis', label: 'Clinical Findings / Diagnosis', val: diagnosis, set: setDiagnosis, icon: Stethoscope },
                  { id: 'advice', label: 'Treatment / Prescribed Meds', val: advice, set: setAdvice, icon: ClipboardList }
              ].map(field => (
                  <div key={field.id} className="space-y-2 group">
                      <div className="flex justify-between items-center">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 group-focus-within:text-teal-600 transition-colors">
                              <field.icon size={12}/> {field.label}
                          </label>
                          <div className="flex gap-2">
                              <button onClick={() => handleRefine(field.id as any)} className={`p-1.5 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 transition-colors ${isRefining === field.id ? 'animate-pulse' : ''}`}>
                                  {isRefining === field.id ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14}/>}
                              </button>
                              <button onClick={() => handleVoice(field.id)} className={`p-1.5 rounded-lg transition-all ${isRecording === field.id ? 'bg-red-500 text-white animate-bounce' : 'bg-teal-50 text-teal-600 hover:bg-teal-100'}`}>
                                  <Mic size={14}/>
                              </button>
                          </div>
                      </div>
                      <textarea 
                        value={field.val} 
                        onChange={e => field.set(e.target.value)} 
                        className="w-full bg-slate-50 border-0 border-b-2 border-slate-100 focus:border-teal-500 focus:bg-white p-4 rounded-xl outline-none text-sm font-medium transition-all no-scrollbar min-h-[100px] resize-none"
                        placeholder="Type or use voice input..."
                      />
                  </div>
              ))}

              <div className="bg-teal-50 p-6 rounded-3xl flex items-center justify-between border border-teal-100">
                  <div><h4 className="font-black text-teal-900 text-sm">Doctor's Fee</h4><p className="text-[10px] text-teal-600 font-bold uppercase">To be billed at Pharmacy</p></div>
                  <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-teal-700">{settings.currencySymbol}</span>
                      <input 
                        type="number" 
                        value={fee} 
                        onChange={e => setFee(e.target.value)}
                        className="bg-white border-2 border-teal-200 w-32 py-3 pl-8 pr-4 rounded-xl text-xl font-black text-teal-900 focus:ring-4 focus:ring-teal-100 outline-none"
                      />
                  </div>
              </div>

              <button 
                onClick={handleSave}
                disabled={isSaving || !complaints}
                className="w-full bg-teal-900 text-white py-5 rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                  {isSaving ? <Loader2 className="animate-spin"/> : <Check size={20}/>} 
                  Save Treatment & Handover
              </button>
          </div>
      </div>
  );
};
