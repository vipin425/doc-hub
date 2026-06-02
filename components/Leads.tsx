
import React, { useState } from 'react';
import { Lead, Customer, Supplier } from '../types';
import { findBusinessLeads } from '../services/geminiService';
import * as StorageService from '../services/storageService';
import { Search, MapPin, Star, Globe, Phone, UserPlus, Truck, Loader2, Info, CheckCircle } from 'lucide-react';

interface Props {
    onUpdate: () => void;
}

export const Leads: React.FC<Props> = ({ onUpdate }) => {
  const [query, setQuery] = useState('');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Track added items to disable buttons
  const [addedCustomers, setAddedCustomers] = useState<Set<string>>(new Set());
  const [addedSuppliers, setAddedSuppliers] = useState<Set<string>>(new Set());

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    
    setLoading(true);
    setError(null);
    setLeads([]);
    setAddedCustomers(new Set());
    setAddedSuppliers(new Set());

    try {
        const results = await findBusinessLeads(query);
        setLeads(results);
        if (!results || results.length === 0) {
            setError("AI couldn't find any results. Try a more specific location.");
        }
    } catch (err: any) {
        setError(err.message || "Failed to find leads. Check your API key.");
    } finally {
        setLoading(false);
    }
  };

  const getPhone = (lead: Lead): string | null => {
      if (lead.phone && lead.phone.length > 5) return lead.phone;
      const manualPhone = window.prompt(`Phone number missing for ${lead.name}. Please enter it to save:`);
      if (manualPhone) return manualPhone;
      return null;
  };

  const addToCustomers = async (lead: Lead, idx: number) => {
      const phone = getPhone(lead);
      if (!phone) return; 

      const newCustomer: Customer = {
          id: crypto.randomUUID(),
          name: lead.name,
          phoneNumber: phone,
          notes: `Lead from GMB. Rating: ${lead.rating}. Address: ${lead.address}`,
          joinedDate: new Date().toISOString(),
          purchases: [],
          loyaltyPoints: 0,
          totalDebt: 0
      };
      await StorageService.addCustomer(newCustomer);
      
      const newSet = new Set(addedCustomers);
      newSet.add(idx.toString());
      setAddedCustomers(newSet);
      onUpdate(); // Refresh global app state
  };

  const addToSuppliers = async (lead: Lead, idx: number) => {
      const phone = getPhone(lead);
      if (!phone) return; 

      const newSupplier: Supplier = {
          id: crypto.randomUUID(),
          name: lead.name,
          contactPerson: 'Manager',
          phone: phone,
          address: lead.address,
          notes: `Lead from GMB. Rating: ${lead.rating}`
      };
      await StorageService.addSupplier(newSupplier);
      
      const newSet = new Set(addedSuppliers);
      newSet.add(idx.toString());
      setAddedSuppliers(newSet);
      onUpdate(); // Refresh global app state
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Search className="text-blue-600" /> Lead Finder (GMB Scraping)
        </h2>
        <p className="text-gray-500">Find new customers or suppliers from Google Maps using AI.</p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <form onSubmit={handleSearch} className="flex gap-4">
              <input 
                type="text" 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Gyms in Mumbai, Cafes in London..."
                className="flex-1 px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button 
                type="submit" 
                disabled={loading || !query}
                className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                  {loading ? <Loader2 className="animate-spin" /> : <Search size={20} />} Find Leads
              </button>
          </form>
          <div className="mt-3 text-xs text-gray-500 bg-blue-50 p-2 rounded-lg flex items-center gap-2">
              <Info size={14} className="text-blue-600"/>
              Note: If a phone number isn't found by AI, you will be prompted to enter it manually.
          </div>
      </div>

      {error && <div className="p-4 bg-red-50 text-red-600 rounded-xl text-center">{error}</div>}

      <div className="grid md:grid-cols-2 gap-4">
          {leads.map((lead, idx) => (
              <div key={idx} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-gray-900 text-lg">{lead.name}</h3>
                      {lead.rating && <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1"><Star size={12} fill="currentColor"/> {lead.rating}</span>}
                  </div>
                  <div className="space-y-1 text-sm text-gray-600 mb-4">
                      <p className="flex items-center gap-2"><MapPin size={14} className="text-gray-400"/> {lead.address}</p>
                      <p className="flex items-center gap-2"><Phone size={14} className="text-gray-400"/> {lead.phone || <span className="text-red-400 italic">No number</span>}</p>
                      {lead.website && <p className="flex items-center gap-2"><Globe size={14} className="text-gray-400"/> <a href={lead.website} target="_blank" className="text-blue-600 hover:underline truncate max-w-[200px]">{lead.website}</a></p>}
                  </div>
                  <div className="flex gap-2 pt-3 border-t border-gray-100">
                      <button 
                        onClick={() => addToCustomers(lead, idx)}
                        disabled={addedCustomers.has(idx.toString())}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${addedCustomers.has(idx.toString()) ? 'bg-green-100 text-green-700' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                      >
                          {addedCustomers.has(idx.toString()) ? <><CheckCircle size={14}/> Added</> : <><UserPlus size={14}/> Add Customer</>}
                      </button>
                      <button 
                        onClick={() => addToSuppliers(lead, idx)}
                        disabled={addedSuppliers.has(idx.toString())}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${addedSuppliers.has(idx.toString()) ? 'bg-purple-100 text-purple-700' : 'bg-purple-50 text-purple-700 hover:bg-purple-100'}`}
                      >
                          {addedSuppliers.has(idx.toString()) ? <><CheckCircle size={14}/> Added</> : <><Truck size={14}/> Add Supplier</>}
                      </button>
                  </div>
              </div>
          ))}
      </div>
    </div>
  );
};
