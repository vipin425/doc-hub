
import React, { useState, useEffect } from 'react';
import { AppSettings, PlanType, DurationType, ViewState, PlanDefinition } from '../types';
import * as StorageService from '../services/storageService';
import { calculateEndDate } from '../services/subscriptionService';
import { ShieldCheck, Check, Calendar, CreditCard, Lock, AlertTriangle, Zap, Crown, Award, Loader2, Settings2, LayoutGrid, CheckSquare, Square, Save } from 'lucide-react';

interface Props {
  settings: AppSettings;
  onUpdate: () => void;
}

export const SuperAdmin: React.FC<Props> = ({ settings, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'license' | 'config'>('license');
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('GOLD');
  const [selectedDuration, setSelectedDuration] = useState<DurationType>('MONTHLY');
  const [isProcessing, setIsProcessing] = useState(false);

  // Configuration State for Plans
  const [editingPlanConfig, setEditingPlanConfig] = useState<Record<PlanType, PlanDefinition>>(settings.planConfig);

  // Refresh editing config if global settings change
  useEffect(() => {
      if (settings.planConfig) {
          setEditingPlanConfig(settings.planConfig);
      }
  }, [settings.planConfig]);

  const plans: Record<PlanType, { label: string, icon: any, color: string, features: string }> = {
      SILVER: { label: "Standard Clinic", icon: Zap, color: "text-slate-500", features: "Basic records, POS, Vitals" },
      GOLD: { label: "Advanced Practice", icon: Award, color: "text-amber-500", features: "Labs, Gallery, AI Digitizer, Tasks" },
      PLATINUM: { label: "Enterprise Hub", icon: Crown, color: "text-indigo-500", features: "Full AI Suite, Bulk CRM, Google Reviews" }
  };

  const handleActivate = () => {
      setIsProcessing(true);
      setTimeout(() => {
          const endDate = calculateEndDate(selectedDuration);
          const newSettings = {
              ...settings,
              subscription: {
                  plan: selectedPlan,
                  startDate: new Date().toISOString(),
                  endDate: endDate,
                  isActive: true
              }
          };
          StorageService.saveSettings(newSettings);
          onUpdate();
          setIsProcessing(false);
          alert(`License Successfully Activated: ${selectedPlan}`);
      }, 1000);
  };

  const updatePlanConfig = (type: PlanType, field: keyof PlanDefinition, value: any) => {
      setEditingPlanConfig(prev => ({
          ...prev,
          [type]: { ...prev[type], [field]: value }
      }));
  };

  const togglePlanFeature = (type: PlanType, feature: ViewState) => {
      const currentFeatures = editingPlanConfig[type].features;
      const newFeatures = currentFeatures.includes(feature)
        ? currentFeatures.filter(f => f !== feature)
        : [...currentFeatures, feature];
      updatePlanConfig(type, 'features', newFeatures);
  };

  const saveConfiguration = () => {
      const newSettings = { ...settings, planConfig: editingPlanConfig };
      StorageService.saveSettings(newSettings);
      onUpdate();
      alert("Platform Configuration Saved Globally!");
  };

  const currentPlan = settings.subscription?.plan || 'TRIAL';
  const endDateStr = settings.subscription?.endDate || new Date().toISOString();
  const daysLeft = Math.ceil((new Date(endDateStr).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  const isExpired = daysLeft < 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-24 no-scrollbar">
      
      {/* Header */}
      <div className="bg-slate-900 text-white p-10 rounded-[3rem] shadow-2xl flex flex-col md:flex-row justify-between items-center relative overflow-hidden">
          <div className="relative z-10 text-center md:text-left">
              <h2 className="text-3xl font-black mb-2 flex items-center justify-center md:justify-start gap-4 uppercase tracking-tighter">
                  <ShieldCheck size={36} className="text-teal-400" /> Clinic OS Admin
              </h2>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Master Console & SaaS Configurator</p>
          </div>
          <div className="mt-8 md:mt-0 flex flex-col items-center md:items-end gap-2 relative z-10">
                <div className="bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-sm min-w-[200px] text-center md:text-right">
                    <p className="text-[9px] text-teal-400 uppercase tracking-widest font-black mb-1">Active License Tier</p>
                    <p className={`text-4xl font-black ${isExpired ? 'text-red-500' : 'text-white'}`}>{currentPlan}</p>
                    <p className="text-[10px] mt-1 font-bold text-slate-400 uppercase tracking-tighter">
                        {isExpired ? 'Expired' : 'Expires'}: {new Date(endDateStr).toLocaleDateString()}
                    </p>
                </div>
          </div>
          <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-teal-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="flex bg-white p-1 rounded-2xl border border-slate-200 shadow-sm max-w-sm mx-auto">
          <button onClick={() => setActiveTab('license')} className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === 'license' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}>License Manager</button>
          <button onClick={() => setActiveTab('config')} className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === 'config' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}>Rates & Modules</button>
      </div>

      {activeTab === 'license' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
            <div className="grid md:grid-cols-3 gap-6">
                {(Object.keys(plans) as PlanType[]).map((pType) => {
                    const info = plans[pType];
                    const isSelected = selectedPlan === pType;
                    const config = editingPlanConfig[pType];
                    return (
                        <div 
                          key={pType}
                          onClick={() => setSelectedPlan(pType)}
                          className={`bg-white p-8 rounded-[2.5rem] border-2 cursor-pointer transition-all relative overflow-hidden flex flex-col items-center text-center ${
                              isSelected ? 'border-teal-500 shadow-2xl scale-[1.03] z-10' : 'border-slate-100 hover:border-slate-200'
                          }`}
                        >
                            <div className={`p-4 rounded-2xl mb-4 ${isSelected ? 'bg-teal-50 text-teal-600' : 'bg-slate-50 text-slate-400'}`}>
                                <info.icon size={32} strokeWidth={3} />
                            </div>
                            <h4 className="text-lg font-black text-slate-800 uppercase tracking-tighter">{config?.name || pType}</h4>
                            <p className="text-xl font-black text-teal-600 mt-1 mb-2">{config?.price || '--'}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mb-4">{info.label}</p>
                            <p className="text-xs text-slate-500 font-medium leading-relaxed">{config?.features.length || 0} Modules Activated</p>
                            
                            {isSelected && (
                                <div className="absolute top-0 right-0 bg-teal-500 text-white p-2 rounded-bl-2xl">
                                    <Check size={16} strokeWidth={4} />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 space-y-8">
                <div className="flex flex-col md:flex-row gap-8 items-center">
                    <div className="flex-1 w-full space-y-4">
                        <div className="flex items-center gap-2">
                          <Calendar size={18} className="text-teal-600" />
                          <h3 className="font-black text-slate-800 text-xs uppercase tracking-[0.2em]">License Duration</h3>
                        </div>
                        <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] w-full border border-slate-200">
                            {(['MONTHLY', 'HALF_YEARLY', 'YEARLY'] as DurationType[]).map(dur => (
                                <button
                                    key={dur}
                                    onClick={() => setSelectedDuration(dur)}
                                    className={`flex-1 py-4 rounded-xl text-[10px] font-black uppercase tracking-tighter transition-all ${selectedDuration === dur ? 'bg-white text-slate-900 shadow-md scale-[1.02]' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    {dur === 'MONTHLY' ? '1 Month' : dur === 'HALF_YEARLY' ? '6 Months' : '1 Year'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="w-full md:w-auto">
                        <button 
                            onClick={handleActivate}
                            disabled={isProcessing}
                            className="w-full md:w-auto bg-slate-900 text-white px-12 py-6 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] hover:bg-black transition-all shadow-2xl disabled:opacity-50 active:scale-95 flex items-center justify-center gap-4"
                        >
                            {isProcessing ? <><Loader2 size={18} className="animate-spin"/> Processing...</> : <><CreditCard size={18}/> Push License</>}
                        </button>
                    </div>
                </div>

                <div className="flex items-start gap-4 p-6 bg-amber-50 rounded-[2rem] border border-amber-100">
                    <AlertTriangle className="text-amber-600 shrink-0" size={24} />
                    <div className="space-y-1">
                        <p className="text-xs font-black text-amber-900 uppercase tracking-tight">Technical Directive</p>
                        <p className="text-[11px] text-amber-700 font-medium leading-relaxed">
                            Activating a license tier will instantly unlock the corresponding modules for all users across this workspace. This action overrides local subscription state.
                        </p>
                    </div>
                </div>
            </div>
          </div>
      )}

      {activeTab === 'config' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <div className="grid lg:grid-cols-3 gap-6">
                  {(['SILVER', 'GOLD', 'PLATINUM'] as PlanType[]).map(type => (
                      <div key={type} className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col gap-4">
                          <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                                <div className={`p-3 rounded-2xl ${type === 'PLATINUM' ? 'bg-indigo-50 text-indigo-600' : type === 'GOLD' ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-500'}`}>
                                    <Settings2 size={24}/>
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 uppercase tracking-tighter">{type} TIER</h3>
                                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Rate & Functionality</p>
                                </div>
                          </div>
                          
                          <div className="space-y-4">
                              <div className="space-y-1">
                                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Plan Display Name</label>
                                  <input 
                                    value={editingPlanConfig[type]?.name || ''} 
                                    onChange={e => updatePlanConfig(type, 'name', e.target.value)}
                                    className="w-full p-3 bg-slate-50 border-0 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-teal-500/20"
                                  />
                              </div>
                              <div className="space-y-1">
                                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Rate / Price Text</label>
                                  <input 
                                    value={editingPlanConfig[type]?.price || ''} 
                                    onChange={e => updatePlanConfig(type, 'price', e.target.value)}
                                    className="w-full p-3 bg-slate-50 border-0 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-teal-500/20"
                                  />
                              </div>
                          </div>

                          <div className="mt-2 flex-1">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block mb-3">Allowed Modules</label>
                              <div className="grid grid-cols-1 gap-1 max-h-[300px] overflow-y-auto no-scrollbar">
                                  {Object.values(ViewState).filter(v => v !== ViewState.SUPER_ADMIN).map(view => {
                                      const isChecked = editingPlanConfig[type]?.features.includes(view);
                                      return (
                                          <div 
                                            key={view} 
                                            onClick={() => togglePlanFeature(type, view)}
                                            className={`flex items-center gap-3 p-2 rounded-xl cursor-pointer transition-colors ${isChecked ? 'bg-teal-50 text-teal-700' : 'bg-transparent text-slate-400 hover:bg-slate-50'}`}
                                          >
                                              {isChecked ? <CheckSquare size={16}/> : <Square size={16}/>}
                                              <span className="text-[10px] font-black uppercase tracking-tighter truncate">{view}</span>
                                          </div>
                                      );
                                  })}
                              </div>
                          </div>
                      </div>
                  ))}
              </div>

              <div className="flex justify-center pt-8">
                  <button 
                    onClick={saveConfiguration}
                    className="bg-slate-900 text-white px-12 py-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all flex items-center gap-3"
                  >
                      <Save size={18}/> Commit Global Platform Config
                  </button>
              </div>
          </div>
      )}
    </div>
  );
};
