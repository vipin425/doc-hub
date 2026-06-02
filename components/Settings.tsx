
import React, { useState } from 'react';
import { AppSettings } from '../types';
import * as StorageService from '../services/storageService';
import { 
  Save, Store, MapPin, Phone, Briefcase, Globe, Loader2, 
  IndianRupee, Receipt, Image as ImageIcon, CreditCard, 
  Ruler, Type, Lock 
} from 'lucide-react';

interface Props {
  settings: AppSettings & { serverUrl?: string, syncToken?: string };
  onUpdate: () => void;
}

export const Settings: React.FC<Props> = ({ settings, onUpdate }) => {
  const [isSaving, setIsSaving] = useState(false);
  
  // State for all AppSettings fields
  const [formData, setFormData] = useState({
    shopName: settings.shopName || '',
    shopPhone: settings.shopPhone || '',
    businessType: settings.businessType || '',
    shopAddress: settings.shopAddress || '',
    currencySymbol: settings.currencySymbol || '₹',
    taxNumber: settings.taxNumber || '',
    shopLogo: settings.shopLogo || '',
    invoiceFooter: settings.invoiceFooter || 'Thank you for your visit!',
    upiId: settings.upiId || '',
    measurementUnit: settings.measurementUnit || 'Metric',
    serverUrl: settings.serverUrl || '',
    syncToken: settings.syncToken || ''
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    const newSettings = {
      ...settings,
      ...formData,
      serverUrl: formData.serverUrl.trim() || undefined,
      syncToken: formData.syncToken.trim() || undefined
    };

    await StorageService.saveSettings(newSettings);
    onUpdate();
    setIsSaving(false);
    alert("System configuration synchronized and saved!");
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">System Settings</h2>
            <p className="text-sm text-slate-500 font-medium uppercase tracking-wider">Configure your clinic and branding</p>
          </div>
          {settings.serverUrl && (
            <span className="bg-teal-100 text-teal-700 text-[10px] font-black px-4 py-1.5 rounded-full uppercase flex items-center gap-2 border border-teal-200 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-teal-500 animate-pulse"></div>
                Hostinger Cloud Active
            </span>
          )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
            
            {/* SECTION: Clinic Identity */}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                    <Store size={14} className="text-teal-600"/> Clinic Identity
                </h3>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Clinic Name (Shortcut Field)</label>
                    <input 
                        type="text" 
                        id="shop-name-input"
                        name="shopName"
                        value={formData.shopName}
                        onChange={handleChange}
                        className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm"
                        placeholder="e.g. Apollo Dental Hub"
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Contact Phone</label>
                    <input 
                        type="text" 
                        name="shopPhone"
                        value={formData.shopPhone}
                        onChange={handleChange}
                        className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm"
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Address</label>
                    <textarea 
                        name="shopAddress"
                        value={formData.shopAddress}
                        onChange={handleChange}
                        className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm h-24 resize-none"
                    />
                </div>
            </div>

            {/* SECTION: Business & Localization */}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                    <Globe size={14} className="text-blue-600"/> Business & Region
                </h3>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Specialization</label>
                    <input
                        type="text"
                        name="businessType"
                        value={formData.businessType}
                        onChange={handleChange}
                        className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm"
                        placeholder="Dentist, Physiotherapist, etc."
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Currency Symbol</label>
                        <input 
                            type="text" 
                            name="currencySymbol"
                            value={formData.currencySymbol}
                            onChange={handleChange}
                            className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Units</label>
                        <select 
                            name="measurementUnit"
                            value={formData.measurementUnit}
                            onChange={handleChange}
                            className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm appearance-none"
                        >
                            <option value="Metric">Metric (cm/kg)</option>
                            <option value="Imperial">Imperial (in/lb)</option>
                        </select>
                    </div>
                </div>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Tax / GST Number</label>
                    <input 
                        type="text" 
                        name="taxNumber"
                        value={formData.taxNumber}
                        onChange={handleChange}
                        className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm"
                        placeholder="Optional"
                    />
                </div>
            </div>

            {/* SECTION: Branding & Invoices */}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                    <ImageIcon size={14} className="text-purple-600"/> Invoicing & Branding
                </h3>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Clinic Logo (Direct URL)</label>
                    <input 
                        type="text" 
                        name="shopLogo"
                        value={formData.shopLogo}
                        onChange={handleChange}
                        className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm"
                        placeholder="https://yourwebsite.com/logo.png"
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">UPI ID for QR Payments</label>
                    <input 
                        type="text" 
                        name="upiId"
                        value={formData.upiId}
                        onChange={handleChange}
                        className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm"
                        placeholder="user@upi"
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">Prescription/Bill Footer</label>
                    <textarea 
                        name="invoiceFooter"
                        value={formData.invoiceFooter}
                        onChange={handleChange}
                        className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm h-20 resize-none"
                    />
                </div>
            </div>

            {/* SECTION: Cloud Synchronization (Hostinger) */}
            <div className="bg-slate-900 text-white p-6 rounded-[2.5rem] shadow-xl space-y-4 border border-slate-800 flex flex-col justify-between">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="font-black text-xs uppercase tracking-widest flex items-center gap-2">
                            <Globe size={18} className="text-teal-400"/> Hostinger Cloud Sync
                        </h3>
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold leading-relaxed">
                        Connect your Hostinger VPS or Domain API to synchronize patient records. 
                    </p>
                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Server Access Endpoint</label>
                        <input 
                            type="text" 
                            name="serverUrl"
                            value={formData.serverUrl}
                            onChange={handleChange}
                            className="w-full bg-white/10 border-0 rounded-2xl p-4 outline-none text-white font-mono text-xs placeholder:text-white/20 focus:ring-2 focus:ring-teal-500/50 transition-all"
                            placeholder="https://api.yourclinic.com"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-1"><Lock size={10}/> Sync Secret Token</label>
                        <input 
                            type="password" 
                            name="syncToken"
                            value={formData.syncToken}
                            onChange={handleChange}
                            className="w-full bg-white/10 border-0 rounded-2xl p-4 outline-none text-white font-mono text-xs placeholder:text-white/20 focus:ring-2 focus:ring-teal-500/50 transition-all"
                            placeholder="Enter sync password"
                        />
                    </div>
                </div>
                
                <div className="pt-4 flex items-center gap-2 text-[10px] font-bold text-slate-500">
                    <div className={`w-2 h-2 rounded-full ${formData.serverUrl ? 'bg-green-500' : 'bg-slate-700'}`}></div>
                    {formData.serverUrl ? 'Connection string defined' : 'Running in local-only mode'}
                </div>
            </div>
        </div>

        <button 
          type="submit" 
          disabled={isSaving}
          className="w-full bg-slate-900 text-white py-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-[0.99]"
        >
          {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />} 
          Save System Configuration
        </button>
      </form>
    </div>
  );
};
