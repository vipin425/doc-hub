
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Customer, AppSettings, Purchase, GalleryItem, DietPlan, LabReport, Prescription, Measurement } from '../types';
import * as StorageService from '../services/storageService';
import { generateDietPlan, analyzeLabReport, formatPrescription, refineClinicalNotes } from '../services/geminiService';
import { LoyaltyCardModal } from './LoyaltyCardModal';
import { printInvoice, printDietPlan, printPrescription } from '../services/invoiceService';
import { 
  Users, Search, Plus, Phone, Edit, Trash2, ChevronRight, ArrowLeft, 
  CreditCard, Gift, FileText, Camera, Upload, Eye, Check, X, 
  Images, Activity, Pill, Utensils, AlertTriangle, FileBarChart, Save, Loader2, Download, RefreshCw, Mic, StopCircle, FilePlus, Scale, Sparkles, LayoutGrid, ClipboardList, Stethoscope, IndianRupee, Wand2, Calendar, History, Ruler
} from 'lucide-react';

interface Props {
  customers: Customer[];
  onUpdate: () => void;
  settings: AppSettings;
}

const DIET_GOALS = [
    "Weight Loss", "Weight Gain", "Weight Maintenance", "Muscle Gain",
    "Diabetes Management (Type 2)", "PCOS Management", "Hypertension (DASH)",
    "Heart Health", "Renal/Kidney Friendly", "High Protein", "Keto",
    "Thyroid Management", "Digestive Health (GERD/IBS)", "Pregnancy Nutrition",
    "Child Nutrition", "Immunity Boosting", "Skin & Hair Care", "Detox Plan", "Other"
];

declare global {
    interface Window {
        webkitSpeechRecognition: any;
        SpeechRecognition: any;
    }
}

export const CustomerManager: React.FC<Props> = ({ customers, onUpdate, settings }) => {
  const [view, setView] = useState<'list' | 'detail' | 'new' | 'edit'>('list');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Tab/Section Logic
  const [activeTab, setActiveTab] = useState<'hub' | 'info' | 'history' | 'gallery' | 'diet' | 'reports' | 'prescriptions' | 'new_visit'>('hub');
  const [showLoyaltyModal, setShowLoyaltyModal] = useState(false);
  
  // New Visit Clinical State
  const [visitId, setVisitId] = useState<string | null>(null);
  const [originalVisitDate, setOriginalVisitDate] = useState<string | null>(null);
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [visitComplaints, setVisitComplaints] = useState('');
  const [visitDiagnosis, setVisitDiagnosis] = useState('');
  const [visitAdvice, setVisitAdvice] = useState('');
  const [visitFee, setVisitFee] = useState('0');
  const [visitSaving, setVisitSaving] = useState(false);
  
  // AI and Voice States
  const [refiningField, setRefiningField] = useState<'complaints' | 'diagnosis' | 'advice' | null>(null);
  const [recordingField, setRecordingField] = useState<'complaints' | 'diagnosis' | 'advice' | null>(null);
  const recognitionRef = useRef<any>(null);

  // Vitals State
  const [weightInput, setWeightInput] = useState('');
  const [heightInput, setHeightInput] = useState(''); // Always in CM for storage
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [calculatedBmi, setCalculatedBmi] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Customer>>({});

  // Gallery/Diet/Reports States
  const [galleryFile, setGalleryFile] = useState<string | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [galleryType, setGalleryType] = useState<'Before' | 'After' | 'General'>('General');
  
  const [dietGoal, setDietGoal] = useState('Weight Loss');
  const [dietPref, setDietPref] = useState('Veg');
  const [dietGenerating, setDietGenerating] = useState(false);
  const [generatedDiet, setGeneratedDiet] = useState('');
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);

  const [reportFile, setReportFile] = useState<string | null>(null);
  const reportInputRef = useRef<HTMLInputElement>(null);
  const [reportAnalyzing, setReportAnalyzing] = useState(false);
  const [pendingReport, setPendingReport] = useState<Omit<LabReport, 'id' | 'date'> | null>(null);

  const viewingCustomer = customers.find(c => c.id === selectedCustomerId);

  const filteredCustomers = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(term) || 
      c.phoneNumber.includes(term)
    );
  }, [customers, searchTerm]);

  // Initial load of vitals
  useEffect(() => {
      if (viewingCustomer) {
          resetConsultationForm();
          setActiveTab(window.innerWidth < 768 ? 'hub' : 'info');
          if (viewingCustomer.measurements && viewingCustomer.measurements.length > 0) {
              const latest = viewingCustomer.measurements[viewingCustomer.measurements.length - 1];
              setWeightInput(latest.weight?.toString() || '');
              const hCm = latest.height || 0;
              setHeightInput(hCm.toString());
              
              // Pre-calculate feet/inches for the UI toggle
              if (hCm > 0) {
                const totalInches = hCm / 2.54;
                setHeightFeet(Math.floor(totalInches / 12).toString());
                setHeightInches(Math.round(totalInches % 12).toString());
              }
              setCalculatedBmi(latest.bmi?.toFixed(1) || null);
          }
          setGeneratedDiet('');
          setReportFile(null);
          setGalleryFile(null);
      }
  }, [viewingCustomer?.id]);

  // Sync Feet/Inches to CM
  useEffect(() => {
      if (heightUnit === 'ft') {
          const f = parseFloat(heightFeet) || 0;
          const i = parseFloat(heightInches) || 0;
          if (f > 0 || i > 0) {
              const totalCm = (f * 12 + i) * 2.54;
              setHeightInput(totalCm.toFixed(1));
          }
      }
  }, [heightFeet, heightInches, heightUnit]);

  // Sync CM to Feet/Inches (for when user switches from CM to FT)
  useEffect(() => {
      if (heightUnit === 'cm' && heightInput) {
          const hCm = parseFloat(heightInput);
          if (hCm > 0) {
              const totalInches = hCm / 2.54;
              setHeightFeet(Math.floor(totalInches / 12).toString());
              setHeightInches(Math.round(totalInches % 12).toString());
          }
      }
  }, [heightUnit]);

  // Final BMI Calculation
  useEffect(() => {
      if (weightInput && heightInput) {
          const w = parseFloat(weightInput);
          const h = parseFloat(heightInput);
          if (w > 0 && h > 0) {
              const bmi = w / ((h / 100) * (h / 100));
              setCalculatedBmi(bmi.toFixed(1));
          } else setCalculatedBmi(null);
      }
  }, [weightInput, heightInput]);

  const resetConsultationForm = () => {
    setVisitId(null);
    setOriginalVisitDate(null);
    setVisitDate(new Date().toISOString().split('T')[0]);
    setVisitComplaints('');
    setVisitDiagnosis('');
    setVisitAdvice('');
    setVisitFee('0');
  };

  const handleEditVisit = (p: Purchase) => {
    setVisitId(p.id);
    setOriginalVisitDate(p.date);
    setVisitDate(new Date(p.date).toISOString().split('T')[0]);
    setVisitComplaints(p.complaints || '');
    setVisitDiagnosis(p.diagnosis || '');
    setVisitAdvice(p.advice || '');
    setVisitFee(p.totalAmount.toString());
    setActiveTab('new_visit');
  };

  const handleSaveVisit = async () => {
    if (!viewingCustomer) return;
    setVisitSaving(true);
    
    const fee = parseFloat(visitFee) || 0;
    const timestamp = visitId && originalVisitDate ? originalVisitDate : new Date(visitDate).toISOString();
    const targetId = visitId || crypto.randomUUID();
    
    const purchaseData: Purchase = {
        id: targetId,
        date: timestamp,
        items: fee > 0 ? [{ name: 'Consultation Fee', price: fee, quantity: 1 }] : [],
        totalAmount: fee,
        amountPaid: fee,
        amountDue: 0,
        paymentStatus: 'paid',
        complaints: visitComplaints,
        diagnosis: visitDiagnosis,
        advice: visitAdvice,
        summary: visitId ? `Modified Visit: ${visitDiagnosis || 'Checkup'}` : `Consultation: ${visitDiagnosis || 'Checkup'}`
    };

    let updatedPrescriptions = [...(viewingCustomer.prescriptions || [])];
    if (visitAdvice.trim()) {
        const prescObj: Prescription = {
            id: targetId,
            date: timestamp,
            medicines: visitAdvice,
            notes: visitId ? `Updated Advice (Visit: ${new Date(timestamp).toLocaleDateString()})` : `Clinical Record`
        };
        
        const existingIdx = updatedPrescriptions.findIndex(pr => pr.id === targetId);
        if (existingIdx > -1) {
            updatedPrescriptions[existingIdx] = prescObj;
        } else {
            updatedPrescriptions.push(prescObj);
        }
    }

    if (visitId) {
        const updatedPurchases = viewingCustomer.purchases.map(p => p.id === visitId ? purchaseData : p);
        await StorageService.updateCustomer({ ...viewingCustomer, purchases: updatedPurchases, prescriptions: updatedPrescriptions });
    } else {
        await StorageService.updateCustomer({ ...viewingCustomer, prescriptions: updatedPrescriptions });
        await StorageService.addPurchaseToCustomer(viewingCustomer.id, purchaseData);
    }

    onUpdate();
    setVisitSaving(false);
    setActiveTab('hub');
    alert(visitId ? "Medical Record Updated!" : "New Visit Recorded!");
    resetConsultationForm();
  };

  const toggleVoiceInput = (field: 'complaints' | 'diagnosis' | 'advice') => {
      if (recordingField === field) {
          if (recognitionRef.current) {
              recognitionRef.current.stop();
              recognitionRef.current = null;
          }
          setRecordingField(null);
      } else {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) return alert("Browser does not support voice input.");
          
          if (recognitionRef.current) {
              recognitionRef.current.stop();
          }

          const rec = new SR();
          rec.continuous = true;
          rec.interimResults = false;
          
          rec.onresult = (event: any) => {
              let trans = '';
              for (let i = event.resultIndex; i < event.results.length; ++i) {
                  if (event.results[i].isFinal) trans += event.results[i][0].transcript;
              }
              if (trans) {
                  if (field === 'complaints') setVisitComplaints(p => p + (p ? ' ' : '') + trans);
                  if (field === 'diagnosis') setVisitDiagnosis(p => p + (p ? ' ' : '') + trans);
                  if (field === 'advice') setVisitAdvice(p => p + (p ? ' ' : '') + trans);
              }
          };

          rec.onend = () => {
              if (recordingField === field) {
                  try { rec.start(); } catch(e) {}
              }
          };

          rec.onerror = (e: any) => {
              console.error("Voice Error", e);
              setRecordingField(null);
          };

          rec.start();
          recognitionRef.current = rec;
          setRecordingField(field);
      }
  };

  const handleRefineAI = async (field: 'complaints' | 'diagnosis' | 'advice') => {
      const val = field === 'complaints' ? visitComplaints : field === 'diagnosis' ? visitDiagnosis : visitAdvice;
      if (!val.trim()) return;
      setRefiningField(field);
      try {
          const refined = await refineClinicalNotes(val, field);
          if (field === 'complaints') setVisitComplaints(refined);
          if (field === 'diagnosis') setVisitDiagnosis(refined);
          if (field === 'advice') setVisitAdvice(refined);
      } finally { setRefiningField(null); }
  };

  const saveGalleryImage = async () => {
      if (!viewingCustomer || !galleryFile) return;
      const newItem: GalleryItem = { id: crypto.randomUUID(), date: new Date().toISOString(), url: galleryFile, type: galleryType };
      await StorageService.updateCustomer({ ...viewingCustomer, gallery: [...(viewingCustomer.gallery || []), newItem] });
      onUpdate(); setGalleryFile(null); alert("Photo Saved!");
  };

  const handleAnalyzeReport = async () => {
      if (!viewingCustomer || !reportFile) return;
      setReportAnalyzing(true);
      try {
          const analysis = await analyzeLabReport(reportFile);
          const newReport: LabReport = { id: crypto.randomUUID(), date: new Date().toISOString(), ...analysis };
          await StorageService.updateCustomer({ ...viewingCustomer, labReports: [...(viewingCustomer.labReports || []), newReport] });
          onUpdate(); setReportFile(null); alert("Report Analyzed & Saved!");
      } catch (e) { alert("Analysis failed."); }
      finally { setReportAnalyzing(false); }
  };

  const handleGenerateDiet = async () => {
    if (!viewingCustomer) return;
    setDietGenerating(true);
    try {
        const bmi = calculatedBmi || "N/A";
        const plan = await generateDietPlan(viewingCustomer, dietGoal, dietPref, bmi);
        setGeneratedDiet(plan);
    } catch (e) { alert("Failed to generate diet plan."); }
    finally { setDietGenerating(false); }
  };

  if (view === 'list') return (
    <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div><h2 className="text-2xl font-bold text-gray-800">Patients</h2><p className="text-sm text-gray-500">Practice database.</p></div>
            <button onClick={() => { setFormData({}); setView('new'); }} className="w-full sm:w-auto bg-teal-600 text-white px-4 py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-teal-700 shadow-lg shadow-teal-100 font-bold"><Plus size={18} /> New Patient</button>
        </div>
        <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex gap-2 sticky top-0 z-10"><Search className="text-gray-400" size={20} /><input type="text" placeholder="Search name or phone..." className="flex-1 outline-none text-base" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} /></div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map(c => (
                <div key={c.id} onClick={() => { setSelectedCustomerId(c.id); setView('detail'); }} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all cursor-pointer group flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-xl">{c.name.charAt(0).toUpperCase()}</div>
                    <div className="flex-1"><h3 className="font-bold text-gray-800">{c.name}</h3><p className="text-xs text-gray-500">{c.phoneNumber}</p></div>
                    <ChevronRight size={18} className="text-gray-300" />
                </div>
            ))}
        </div>
    </div>
  );

  if (view === 'new' || view === 'edit') return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-bottom-4">
        <button onClick={() => setView('list')} className="flex items-center gap-2 text-gray-500"><ArrowLeft size={18} /> Back</button>
        <h2 className="text-2xl font-bold text-gray-800">{view === 'new' ? 'New Patient' : 'Edit Profile'}</h2>
        <form onSubmit={async (e) => { 
            e.preventDefault();
            if (view === 'new') await StorageService.addCustomer({ id: crypto.randomUUID(), joinedDate: new Date().toISOString(), purchases: [], loyaltyPoints: 0, totalDebt: 0, ...formData } as Customer);
            else if (viewingCustomer) await StorageService.updateCustomer({ ...viewingCustomer, ...formData });
            onUpdate(); setView('list'); setFormData({});
        }} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
            <input required placeholder="Name" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 border rounded-xl" />
            <input required placeholder="WhatsApp Phone" value={formData.phoneNumber || ''} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} className="w-full p-3 border rounded-xl" />
            <div className="grid grid-cols-2 gap-4">
                <input type="number" placeholder="Age" value={formData.age || ''} onChange={e => setFormData({...formData, age: e.target.value})} className="w-full p-3 border rounded-xl" />
                <select value={formData.gender || 'Male'} onChange={e => setFormData({...formData, gender: e.target.value as any})} className="w-full p-3 border rounded-xl bg-white">
                    <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
                </select>
            </div>
            <textarea placeholder="Medical History / Allergies" value={formData.medicalHistory || ''} onChange={e => setFormData({...formData, medicalHistory: e.target.value})} className="w-full p-3 border rounded-xl h-24" />
            <button type="submit" className="w-full bg-teal-600 text-white py-3 rounded-xl font-bold">Save Patient</button>
        </form>
    </div>
  );

  if (!viewingCustomer) return null;

  const SECTIONS = [
      { id: 'info', label: 'Vitals', icon: Scale, color: 'bg-blue-50 text-blue-600' },
      { id: 'prescriptions', label: 'Rx Vault', icon: Pill, color: 'bg-teal-50 text-teal-600' },
      { id: 'reports', label: 'Labs', icon: FileBarChart, color: 'bg-purple-50 text-purple-600' },
      { id: 'gallery', label: 'Photos', icon: Images, color: 'bg-orange-50 text-orange-600' },
      { id: 'diet', label: 'Diet', icon: Utensils, color: 'bg-green-50 text-green-600' },
      { id: 'history', label: 'History', icon: FileText, color: 'bg-slate-50 text-slate-600' },
  ];

  return (
      <div className="flex flex-col h-full">
          <div className="bg-white md:bg-transparent -mx-4 px-4 py-3 border-b border-gray-200 md:border-0 md:mx-0 md:px-0 flex justify-between items-center sticky top-0 z-30">
              <div className="flex items-center gap-2">
                  <button onClick={() => setView('list')} className="p-2 -ml-2 rounded-full hover:bg-black/5"><ArrowLeft size={22}/></button>
                  <div><h2 className="text-lg md:text-2xl font-bold">{viewingCustomer.name}</h2><p className="text-[10px] text-gray-500 uppercase">{viewingCustomer.age || '--'} Y/O • {viewingCustomer.gender || '--'}</p></div>
              </div>
              <div className="flex gap-1">
                  <button onClick={() => setShowLoyaltyModal(true)} className="p-2 text-yellow-600 bg-yellow-50 rounded-lg border border-yellow-100"><Gift size={18}/></button>
                  <button onClick={() => { setFormData(viewingCustomer); setView('edit'); }} className="p-2 text-gray-600 bg-white border border-gray-200 rounded-lg"><Edit size={18}/></button>
              </div>
          </div>

          <div className="my-4">
              <div className="hidden md:flex gap-2 overflow-x-auto no-scrollbar">
                  <button onClick={() => { resetConsultationForm(); setActiveTab('new_visit'); }} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all border ${activeTab === 'new_visit' ? 'bg-teal-900 text-white border-teal-900 shadow-lg' : 'bg-teal-50 text-teal-700 border-teal-100'}`}><Stethoscope size={16}/> Consultation</button>
                  {SECTIONS.map(s => <button key={s.id} onClick={() => setActiveTab(s.id as any)} className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm font-bold transition-all border ${activeTab === s.id ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-gray-500 border-gray-200'}`}><s.icon size={16} /> {s.label}</button>)}
              </div>
              {activeTab === 'hub' && (
                  <div className="md:hidden space-y-4">
                      <div className="bg-teal-900 text-white p-6 rounded-3xl flex justify-between items-center shadow-lg active:scale-95 transition-transform" onClick={() => { resetConsultationForm(); setActiveTab('new_visit'); }}>
                          <div className="flex items-center gap-4"><div className="p-3 bg-white/10 rounded-2xl"><Stethoscope size={32}/></div><div><p className="text-xl font-bold">New Visit</p><p className="text-xs text-teal-200">Start clinical session</p></div></div><Plus size={24}/>
                      </div>
                      <div className="grid grid-cols-2 gap-3">{SECTIONS.map(s => <button key={s.id} onClick={() => setActiveTab(s.id as any)} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center justify-center gap-3 active:scale-95 transition-all text-center"><div className={`p-3 rounded-2xl ${s.color}`}><s.icon size={28} /></div><span className="text-sm font-bold text-gray-700 leading-tight">{s.label}</span></button>)}</div>
                  </div>
              )}
              {activeTab !== 'hub' && <button onClick={() => setActiveTab('hub')} className="md:hidden mb-4 flex items-center gap-2 text-teal-600 font-bold text-sm bg-teal-50 px-3 py-2 rounded-lg"><LayoutGrid size={16}/> Patient Hub</button>}
          </div>

          <div className="flex-1 pb-20">
              {activeTab === 'new_visit' && (
                  <div className="animate-in slide-in-from-bottom-2 max-w-3xl mx-auto">
                      <div className="bg-white rounded-3xl shadow-lg border border-teal-100 overflow-hidden">
                          <div className="bg-teal-900 text-white p-5 flex justify-between items-center">
                              <div className="flex items-center gap-3"><ClipboardList size={24}/><h3 className="text-xl font-bold">{visitId ? 'Edit Visit' : 'New Visit'}</h3></div>
                              <div className="flex flex-col items-end">
                                  <div className="flex items-center gap-2 text-xs bg-white/10 px-3 py-1.5 rounded-lg font-bold"><Calendar size={14}/><input type="date" value={visitDate} onChange={e => setVisitDate(e.target.value)} className="bg-transparent border-none outline-none cursor-pointer font-bold text-white" /></div>
                                  {originalVisitDate && <span className="text-[9px] text-teal-200 font-bold mt-1 uppercase">Original: {new Date(originalVisitDate).toLocaleDateString()}</span>}
                              </div>
                          </div>
                          <div className="p-6 space-y-6">
                              {[ {id:'complaints', label:'Symptoms', val:visitComplaints, set:setVisitComplaints}, {id:'diagnosis', label:'Diagnosis', val:visitDiagnosis, set:setVisitDiagnosis}, {id:'advice', label:'Instructions / Meds', val:visitAdvice, set:setVisitAdvice} ].map(f => (
                                  <div key={f.id}>
                                      <div className="flex justify-between items-center mb-2"><label className="text-xs font-bold text-gray-400 uppercase">{f.label}</label><div className="flex gap-2">
                                          <button onClick={() => handleRefineAI(f.id as any)} className={`p-1.5 rounded-lg text-purple-600 bg-purple-50 hover:bg-purple-100 ${refiningField === f.id ? 'animate-pulse' : ''}`}>{refiningField === f.id ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14}/>}</button>
                                          <button onClick={() => toggleVoiceInput(f.id as any)} className={`p-1.5 rounded-lg ${recordingField === f.id ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-blue-50 text-blue-600'}`}><Mic size={14}/></button>
                                      </div></div>
                                      <textarea value={f.val} onChange={e => f.set(e.target.value)} className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-teal-500 h-24 resize-none" />
                                  </div>
                              ))}
                              <div className="bg-teal-50 p-6 rounded-2xl flex justify-between items-center border border-teal-100"><div><h4 className="font-bold text-teal-800">Doctor's Fee</h4><p className="text-xs text-teal-600">Consultation charges</p></div><div className="relative w-40"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-600 font-bold">{settings.currencySymbol}</span>
                              <input type="number" value={visitFee} onChange={e => setVisitFee(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-teal-200 rounded-xl font-bold text-xl" /></div></div>
                              <button onClick={handleSaveVisit} disabled={visitSaving} className="w-full bg-teal-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl">{visitSaving ? <Loader2 className="animate-spin"/> : <Save size={20}/>} {visitId ? 'Update Record & Vault' : 'Save Record & Vault'}</button>
                          </div>
                      </div>
                  </div>
              )}

              {activeTab === 'info' && (
                  <div className="grid md:grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                          <h3 className="font-bold mb-4 flex items-center gap-2 text-gray-800"><Scale className="text-blue-500"/> Patient Vitals</h3>
                          <div className="space-y-4 mb-4">
                              {/* Weight */}
                              <div>
                                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Weight (kg)</label>
                                  <input type="number" value={weightInput} onChange={e => setWeightInput(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-lg font-mono font-bold" placeholder="0.0" />
                              </div>

                              {/* Height with Unit Toggle */}
                              <div>
                                  <div className="flex justify-between items-center mb-1">
                                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Height</label>
                                      <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                                          <button onClick={() => setHeightUnit('cm')} className={`px-2 py-0.5 text-[9px] font-black rounded ${heightUnit === 'cm' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>CM</button>
                                          <button onClick={() => setHeightUnit('ft')} className={`px-2 py-0.5 text-[9px] font-black rounded ${heightUnit === 'ft' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>FEET</button>
                                      </div>
                                  </div>
                                  
                                  {heightUnit === 'cm' ? (
                                      <div className="relative">
                                          <input type="number" value={heightInput} onChange={e => setHeightInput(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-lg font-mono font-bold" placeholder="170" />
                                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 font-bold text-xs">cm</span>
                                      </div>
                                  ) : (
                                      <div className="grid grid-cols-2 gap-3">
                                          <div className="relative">
                                              <input type="number" value={heightFeet} onChange={e => setHeightFeet(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-lg font-mono font-bold" placeholder="5" />
                                              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 font-bold text-xs">ft</span>
                                          </div>
                                          <div className="relative">
                                              <input type="number" value={heightInches} onChange={e => setHeightInches(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-lg font-mono font-bold" placeholder="8" />
                                              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 font-bold text-xs">in</span>
                                          </div>
                                      </div>
                                  )}
                              </div>
                          </div>

                          {calculatedBmi && (
                              <div className={`p-4 rounded-xl text-center border ${parseFloat(calculatedBmi) > 25 ? 'bg-red-50 border-red-100 text-red-700' : 'bg-green-50 border-green-100 text-green-700'}`}>
                                  <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Calculated BMI</p>
                                  <p className="text-4xl font-black">{calculatedBmi}</p>
                                  <p className="text-[10px] font-bold mt-1 uppercase">
                                      {parseFloat(calculatedBmi) < 18.5 ? 'Underweight' : parseFloat(calculatedBmi) < 25 ? 'Normal' : parseFloat(calculatedBmi) < 30 ? 'Overweight' : 'Obese'}
                                  </p>
                              </div>
                          )}

                          <button onClick={async () => { 
                              await StorageService.addMeasurement(viewingCustomer.id, { 
                                  date: new Date().toISOString(), 
                                  weight: parseFloat(weightInput) || 0, 
                                  height: parseFloat(heightInput) || 0, 
                                  bmi: parseFloat(calculatedBmi || '0') 
                              }); 
                              onUpdate(); 
                              alert("Vitals Updated Successfully!"); 
                          }} className="w-full mt-4 bg-blue-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg shadow-blue-100 flex items-center justify-center gap-2 active:scale-95 transition-all">
                              <Check size={18}/> Update Vitals
                          </button>
                      </div>
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                          <h3 className="font-bold mb-4 flex items-center gap-2 text-gray-800"><Activity className="text-purple-500"/> Medical History</h3>
                          <div className="bg-gray-50 p-4 rounded-xl italic text-sm text-gray-600 leading-relaxed border border-slate-100">
                              {viewingCustomer.medicalHistory || "No previous history recorded for this patient."}
                          </div>
                      </div>
                  </div>
              )}

              {activeTab === 'prescriptions' && (
                  <div className="space-y-4">
                      {!viewingCustomer.prescriptions?.length ? <p className="text-center py-10 text-gray-400">No prescriptions in vault.</p> : viewingCustomer.prescriptions.slice().reverse().map(pr => (
                          <div key={pr.id} className="bg-white p-5 rounded-2xl border border-gray-100 flex justify-between items-start">
                              <div><div className="flex items-center gap-2 mb-2"><span className="text-[10px] font-bold bg-teal-100 text-teal-700 px-2 py-0.5 rounded">{new Date(pr.date).toLocaleDateString()}</span><p className="text-xs text-gray-400 italic">{pr.notes}</p></div><div className="text-sm text-gray-700 whitespace-pre-wrap">{pr.medicines}</div></div>
                              <button onClick={() => printPrescription(settings, viewingCustomer, pr)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Download size={18}/></button>
                          </div>
                      ))}
                  </div>
              )}

              {activeTab === 'history' && (
                  <div className="space-y-4">
                      {!viewingCustomer.purchases.length ? <p className="text-center py-10 text-gray-400">No records found.</p> : viewingCustomer.purchases.slice().reverse().map(p => {
                          const isClinical = p.complaints || p.diagnosis || p.advice;
                          return (
                          <div key={p.id} className={`p-5 rounded-2xl shadow-sm border ${isClinical ? 'bg-teal-50/40 border-teal-100' : 'bg-white border-gray-100'}`}>
                              <div className="flex justify-between items-start mb-4"><div><div className="flex items-center gap-2"><p className="text-sm font-bold text-gray-800">{new Date(p.date).toLocaleDateString()}</p>{isClinical && <span className="bg-teal-600 text-white text-[8px] font-bold px-1.5 py-0.5 rounded uppercase">Clinical</span>}</div><p className="text-xs text-gray-500 mt-0.5">{p.summary}</p></div><div className="text-right flex items-center gap-2"><div><p className="font-bold text-gray-900">{settings.currencySymbol}{(p.totalAmount || 0).toFixed(2)}</p><span className={`text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase ${p.amountDue ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>{p.amountDue ? 'Due' : 'Paid'}</span></div>{isClinical && <button onClick={() => handleEditVisit(p)} className="p-2 bg-white border border-gray-200 rounded-lg text-teal-600 hover:shadow-sm"><Edit size={14}/></button>}</div></div>
                              {isClinical && <div className="bg-white/60 p-4 rounded-xl mb-4 border border-teal-50 text-xs space-y-2">{p.complaints && <p><strong>Symptoms:</strong> {p.complaints}</p>}{p.diagnosis && <p><strong>Diagnosis:</strong> {p.diagnosis}</p>}{p.advice && <p><strong>Advice:</strong> {p.advice}</p>}</div>}
                              <div className="border-t border-gray-100 pt-3 flex justify-between items-center"><div className="flex flex-wrap gap-1">{p.items?.map((item, i) => <span key={i} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-lg text-[10px] font-medium">{item.name}</span>)}</div><button onClick={() => printInvoice(settings, p, viewingCustomer)} className="text-blue-600 text-[10px] font-bold">Print Record</button></div>
                          </div>
                      )})}
                  </div>
              )}

              {activeTab === 'reports' && (
                  <div className="grid md:grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-2xl border border-gray-100">
                          <h3 className="font-bold mb-4 flex items-center gap-2"><Upload size={20} className="text-purple-600"/> Upload Lab Report</h3>
                          <div onClick={() => reportInputRef.current?.click()} className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${reportFile ? 'border-purple-400 bg-purple-50' : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'}`}>
                              <input type="file" ref={reportInputRef} onChange={e => { const f = e.target.files?.[0]; if(f){ const r = new FileReader(); r.onloadend = () => setReportFile(r.result as string); r.readAsDataURL(f); }}} accept="image/*" className="hidden" />
                              {reportFile ? <img src={reportFile} className="max-h-40 mx-auto rounded-lg shadow" /> : <><div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mx-auto mb-3"><FileBarChart size={24} /></div><p className="text-sm font-bold text-gray-600">Pick image</p></>}
                          </div>
                          {reportFile && <button onClick={handleAnalyzeReport} disabled={reportAnalyzing} className="w-full mt-4 bg-purple-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2">{reportAnalyzing ? <Loader2 className="animate-spin"/> : <Sparkles size={18}/>} AI Analyze Report</button>}
                      </div>
                      <div className="space-y-4">{!viewingCustomer.labReports?.length ? <p className="text-center py-10 text-gray-400">No lab reports found.</p> : viewingCustomer.labReports.slice().reverse().map(r => (
                          <div key={r.id} className="bg-white p-5 rounded-2xl border border-gray-100"><div className="flex justify-between mb-2 text-[10px] font-bold"><span className="bg-gray-100 px-2 py-0.5 rounded">{new Date(r.date).toLocaleDateString()}</span><span className="text-purple-600">AI ANALYZED</span></div><p className="text-xs text-gray-700 bg-purple-50 p-2 rounded mb-2">{r.summary}</p><div className="space-y-1">{r.items?.map((it, i) => (
                              <div key={i} className="flex justify-between text-[11px] border-b border-gray-50 pb-1 last:border-0"><span className="text-gray-500">{it.testName}</span><span className={`font-bold ${it.status === 'Normal' ? 'text-green-600' : 'text-red-600'}`}>{it.result} {it.units}</span></div>
                          ))}</div></div>
                      ))}</div>
                  </div>
              )}

              {activeTab === 'gallery' && (
                  <div className="bg-white p-6 rounded-2xl border border-gray-100">
                      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
                          <div><h3 className="font-bold flex items-center gap-2"><Images size={20} className="text-orange-500"/> Photo Gallery</h3><p className="text-xs text-gray-500">Clinical progression photos.</p></div>
                          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-xl">
                              <input type="file" ref={galleryInputRef} onChange={e => { const f = e.target.files?.[0]; if(f){ const r = new FileReader(); r.onloadend = () => setGalleryFile(r.result as string); r.readAsDataURL(f); }}} className="hidden" />
                              <select value={galleryType} onChange={e => setGalleryType(e.target.value as any)} className="bg-transparent text-xs font-bold">
                                  <option value="General">General</option><option value="Before">Before</option><option value="After">After</option>
                              </select>
                              <button onClick={() => galleryInputRef.current?.click()} className="bg-white border px-3 py-1.5 rounded-lg text-xs font-bold">{galleryFile ? 'Selected' : 'Pick Photo'}</button>
                              {galleryFile && <button onClick={saveGalleryImage} className="bg-orange-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold">Save</button>}
                          </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                          {!viewingCustomer.gallery?.length ? <p className="col-span-full text-center py-10 text-gray-400">No photos.</p> : viewingCustomer.gallery.map(img => (
                              <div key={img.id} className="relative group rounded-xl overflow-hidden border border-gray-200">
                                  <img src={img.url} className="w-full h-32 object-cover" />
                                  <div className="absolute top-1 left-1"><span className={`text-[8px] font-bold px-1.5 py-0.5 rounded text-white ${img.type === 'Before' ? 'bg-red-500' : img.type === 'After' ? 'bg-green-500' : 'bg-gray-500'}`}>{img.type}</span></div>
                                  <button onClick={async () => await StorageService.updateCustomer({ ...viewingCustomer, gallery: (viewingCustomer.gallery || []).filter(g => g.id !== img.id) })} className="absolute bottom-1 right-1 bg-white/90 text-red-600 p-1 rounded-lg opacity-0 group-hover:opacity-100"><Trash2 size={12}/></button>
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              {activeTab === 'diet' && (
                  <div className="grid lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-gray-100 flex flex-col gap-4">
                          <h3 className="font-bold flex items-center gap-2"><Utensils size={20} className="text-green-600"/> AI Diet Planner</h3>
                          <select value={dietGoal} onChange={e => setDietGoal(e.target.value)} className="w-full p-2 border rounded-lg text-sm bg-gray-50">
                              {DIET_GOALS.map(g => <option key={g} value={g}>{g}</option>)}
                          </select>
                          <div className="flex gap-2">{['Veg', 'Non-Veg', 'Vegan'].map(t => (
                              <button key={t} onClick={() => setDietPref(t)} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold border ${dietPref === t ? 'bg-green-50 border-green-200 text-green-700' : 'bg-white text-gray-500'}`}>{t}</button>
                          ))}</div>
                          <button onClick={handleGenerateDiet} disabled={dietGenerating} className="w-full bg-gradient-to-r from-green-600 to-teal-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg">{dietGenerating ? <Loader2 className="animate-spin" size={18}/> : <Sparkles size={18}/>} Generate Plan</button>
                          {viewingCustomer.dietPlans?.length ? <div className="mt-4 border-t pt-4">
                              <p className="text-xs font-bold text-gray-400 mb-2 uppercase">Saved Plans</p>
                              {viewingCustomer.dietPlans.slice().reverse().map(p => (
                                  <div key={p.id} onClick={() => { setGeneratedDiet(p.content); setDietGoal(p.goal); setEditingPlanId(p.id); }} className={`p-3 rounded-lg border mb-2 cursor-pointer transition-all ${editingPlanId === p.id ? 'bg-green-50 border-green-200' : 'border-gray-50'}`}><p className="font-bold text-[10px]">{p.goal}</p><p className="text-[8px] text-gray-400">{new Date(p.date).toLocaleDateString()}</p></div>
                              ))}
                          </div> : null}
                      </div>
                      <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-gray-100 flex flex-col min-h-[400px]">
                          <div className="flex justify-between items-center mb-4"><h3 className="font-bold text-sm">Plan Details</h3><div className="flex gap-2">
                              {generatedDiet && <button onClick={() => printDietPlan(settings, viewingCustomer, generatedDiet)} className="p-2 text-blue-600 bg-blue-50 rounded-lg"><Download size={16}/></button>}
                              {generatedDiet && <button onClick={async () => { await StorageService.updateCustomer({ ...viewingCustomer, dietPlans: [...(viewingCustomer.dietPlans || []), { id: crypto.randomUUID(), date: new Date().toISOString(), goal: dietGoal, type: dietPref as any, content: generatedDiet }] }); onUpdate(); alert("Plan Saved!"); }} className="bg-teal-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold">Save Plan</button>}
                          </div></div>
                          <textarea value={generatedDiet} onChange={e => setGeneratedDiet(e.target.value)} className="flex-1 w-full p-4 bg-gray-50 border rounded-xl outline-none font-mono text-xs leading-relaxed resize-none" placeholder="Plan content will appear here..." />
                      </div>
                  </div>
              )}
          </div>
          {showLoyaltyModal && <LoyaltyCardModal customer={viewingCustomer} settings={settings} onClose={() => setShowLoyaltyModal(false)} />}
      </div>
  );
};
