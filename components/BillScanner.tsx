
import React, { useState, useRef, useMemo } from 'react';
import { Customer, Purchase, AppSettings } from '../types';
import { analyzeBillImage } from '../services/geminiService';
import * as StorageService from '../services/storageService';
import { Upload, Camera, Check, Loader2, AlertCircle, Search, X, ChevronDown, User } from 'lucide-react';

interface Props {
  customers: Customer[];
  onUpdate: () => void;
  settings: AppSettings;
}

export const BillScanner: React.FC<Props> = ({ customers, onUpdate, settings }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // Searchable Dropdown State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Memoized Filter for Performance
  const filteredCustomers = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(term) || 
      c.phoneNumber.includes(term)
    );
  }, [customers, searchTerm]);

  const handleSelectCustomer = (c: Customer) => {
      setSelectedCustomerId(c.id);
      setSearchTerm(c.name);
      setShowDropdown(false);
  };

  const handleClearSelection = () => {
      setSelectedCustomerId('');
      setSearchTerm('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setAnalysisResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) return;
    
    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await analyzeBillImage(selectedImage);
      setAnalysisResult(result);
    } catch (err: any) {
      setError(err.message || "Failed to analyze document. Please try again or enter manually.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    if (!selectedCustomerId || !analysisResult) return;

    const purchase: Purchase = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      items: (analysisResult.items || []).map((it: any) => ({
          name: it.name || 'Unknown Item',
          price: Number(it.price) || 0,
          quantity: Number(it.quantity) || 1
      })),
      totalAmount: Number(analysisResult.total) || 0,
      summary: analysisResult.summary || "Imported Record",
    };

    StorageService.addPurchaseToCustomer(selectedCustomerId, purchase);
    onUpdate();
    
    // Reset
    setSelectedImage(null);
    setAnalysisResult(null);
    handleClearSelection();
    alert("Record saved successfully!");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20">
      <h2 className="text-2xl font-bold text-gray-800">Scan Medical Record / Bill</h2>
      <p className="text-gray-500">Upload a photo of a prescription or handwritten bill to automatically digitize it.</p>
      
      {/* 1. Select Customer (Searchable Combobox) */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 relative z-40">
        <label className="block text-sm font-medium text-gray-700 mb-2">Assign to Patient</label>
        
        <div className="relative">
            {showDropdown && <div className="fixed inset-0 z-10" onClick={() => setShowDropdown(false)}></div>}
            
            <div className="relative z-50">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <User size={18} />
                </div>
                <input 
                    type="text"
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setShowDropdown(true); if(selectedCustomerId) setSelectedCustomerId(''); }}
                    onFocus={() => setShowDropdown(true)}
                    placeholder="Search Patient Name or Phone..."
                    className={`w-full pl-10 pr-10 py-3 border rounded-xl outline-none focus:ring-2 focus:ring-teal-500 transition-all ${selectedCustomerId ? 'border-teal-500 bg-teal-50 text-teal-800 font-bold' : 'border-gray-200'}`}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {selectedCustomerId ? (
                        <button onClick={handleClearSelection} className="hover:text-red-500"><X size={18} /></button>
                    ) : (
                        <ChevronDown size={18} />
                    )}
                </div>

                {showDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto custom-scrollbar z-[60]">
                        {filteredCustomers.length === 0 ? (
                            <div className="p-4 text-center text-gray-400 text-sm">No patients found.</div>
                        ) : (
                            filteredCustomers.map(c => (
                                <div 
                                    key={c.id} 
                                    onClick={() => handleSelectCustomer(c)}
                                    className="p-3 hover:bg-teal-50 cursor-pointer border-b border-gray-50 last:border-0 flex justify-between items-center group"
                                >
                                    <div>
                                        <p className="font-bold text-gray-800 text-sm group-hover:text-teal-700">{c.name}</p>
                                        <p className="text-xs text-gray-500">{c.phoneNumber}</p>
                                    </div>
                                    {selectedCustomerId === c.id && <Check size={16} className="text-teal-600"/>}
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* 2. Upload Image */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 relative z-10">
        <div 
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                selectedImage ? 'border-teal-500 bg-teal-50' : 'border-gray-300 hover:border-teal-400 hover:bg-gray-50'
            }`}
        >
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                className="hidden" 
            />
            {selectedImage ? (
                <img src={selectedImage} alt="Preview" className="max-h-64 object-contain rounded-lg shadow-sm" />
            ) : (
                <>
                    <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-3">
                        <Camera size={32} />
                    </div>
                    <p className="text-gray-600 font-medium">Click to upload document</p>
                    <p className="text-xs text-gray-400 mt-1">Supports PNG, JPG</p>
                </>
            )}
        </div>

        {selectedImage && !analysisResult && (
             <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
                {isAnalyzing ? (
                    <>
                        <Loader2 className="animate-spin" /> Analyzing with AI...
                    </>
                ) : (
                    <>
                        <Upload size={20} /> Extract Data
                    </>
                )}
            </button>
        )}

        {error && (
            <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg flex items-center gap-2 text-sm">
                <AlertCircle size={16} />
                {error}
            </div>
        )}
      </div>

      {/* 3. Review & Save */}
      {analysisResult && (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-teal-200 animate-in slide-in-from-bottom-4 duration-300 relative z-10">
            <h3 className="font-bold text-lg mb-3 flex items-center gap-2 text-teal-800">
                <Check size={20} className="text-teal-600"/> Analysis Complete
            </h3>
            
            <div className="bg-gray-50 p-4 rounded-xl mb-4 space-y-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-gray-500">Summary</span>
                    <span className="font-medium text-gray-900">{analysisResult.summary}</span>
                </div>
                {analysisResult.customerNotes && (
                    <div className="flex justify-between">
                        <span className="text-gray-500">Clinical Notes</span>
                        <span className="font-medium text-yellow-700 bg-yellow-50 px-2 rounded">{analysisResult.customerNotes}</span>
                    </div>
                )}
                <div className="flex justify-between">
                    <span className="text-gray-500">Items/Services</span>
                    <span className="font-medium text-gray-900">{analysisResult.items?.length || 0}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t pt-2 mt-2">
                    <span className="text-gray-800">Total Value</span>
                    <span className="text-teal-600">{settings.currencySymbol}{(Number(analysisResult.total) || 0).toFixed(2)}</span>
                </div>
            </div>

            <button 
                onClick={handleSave}
                disabled={!selectedCustomerId}
                className="w-full bg-teal-600 text-white py-3 rounded-xl font-semibold hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {selectedCustomerId ? "Save to Patient Record" : "Select a Patient First"}
            </button>
        </div>
      )}
    </div>
  );
};
