
import React, { useState, useEffect } from 'react';
import { Supplier, AppSettings } from '../types';
import * as StorageService from '../services/storageService';
import { Plus, Trash2, Phone, Mail, MapPin, Edit, Truck, X } from 'lucide-react';

export const Suppliers: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    const data = await StorageService.getSuppliers();
    setSuppliers(data);
  };

  const resetForm = () => {
      setEditingId(null);
      setName('');
      setContactPerson('');
      setPhone('');
      setEmail('');
      setAddress('');
  };

  const handleEdit = (s: Supplier) => {
      setEditingId(s.id);
      setName(s.name);
      setContactPerson(s.contactPerson);
      setPhone(s.phone);
      setEmail(s.email || '');
      setAddress(s.address || '');
      setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) return;

    const data: Supplier = {
        id: editingId || crypto.randomUUID(),
        name,
        contactPerson,
        phone,
        email,
        address
    };

    if (editingId) {
        await StorageService.updateSupplier(data);
    } else {
        await StorageService.addSupplier(data);
    }

    refreshData();
    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
      if (confirm("Delete this supplier?")) {
          await StorageService.deleteSupplier(id);
          refreshData();
      }
  };

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Suppliers</h2>
            <p className="text-sm text-gray-500">Manage vendor details for purchase orders.</p>
        </div>
        <button 
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors"
        >
            <Plus size={18} /> Add Supplier
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.length === 0 ? (
              <div className="col-span-full text-center py-10 text-gray-400">
                  <Truck size={48} className="mx-auto mb-2 opacity-20"/>
                  <p>No suppliers added yet.</p>
              </div>
          ) : (
              suppliers.map(s => (
                  <div key={s.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 relative group">
                      <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEdit(s)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit size={16}/></button>
                          <button onClick={() => handleDelete(s.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16}/></button>
                      </div>

                      <h3 className="font-bold text-gray-800 text-lg mb-1">{s.name}</h3>
                      <p className="text-sm text-gray-500 mb-4">{s.contactPerson}</p>

                      <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex items-center gap-2"><Phone size={14}/> {s.phone}</div>
                          {s.email && <div className="flex items-center gap-2"><Mail size={14}/> {s.email}</div>}
                          {s.address && <div className="flex items-center gap-2"><MapPin size={14}/> {s.address}</div>}
                      </div>
                  </div>
              ))
          )}
      </div>

      {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-md p-6 relative">
                  <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24}/></button>
                  <h3 className="text-xl font-bold mb-4">{editingId ? 'Edit Supplier' : 'Add New Supplier'}</h3>
                  <form onSubmit={handleSave} className="space-y-4">
                      <div>
                          <label className="block text-sm font-medium mb-1">Company Name *</label>
                          <input required value={name} onChange={e => setName(e.target.value)} className="w-full p-2 border rounded-lg outline-none" />
                      </div>
                      <div>
                          <label className="block text-sm font-medium mb-1">Contact Person</label>
                          <input value={contactPerson} onChange={e => setContactPerson(e.target.value)} className="w-full p-2 border rounded-lg outline-none" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-1">Phone *</label>
                            <input required value={phone} onChange={e => setPhone(e.target.value)} className="w-full p-2 border rounded-lg outline-none" />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1">Email</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full p-2 border rounded-lg outline-none" />
                          </div>
                      </div>
                      <div>
                          <label className="block text-sm font-medium mb-1">Address</label>
                          <textarea value={address} onChange={e => setAddress(e.target.value)} className="w-full p-2 border rounded-lg outline-none h-20 resize-none" />
                      </div>
                      <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold mt-2 hover:bg-blue-700">{editingId ? 'Update' : 'Save Supplier'}</button>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
