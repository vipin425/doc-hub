
import React, { useState, useEffect } from 'react';
import { Expense, AppSettings, User } from '../types';
import * as StorageService from '../services/storageService';
import { DollarSign, Plus, Trash2, Calendar, FileText } from 'lucide-react';

interface Props {
  settings: AppSettings;
  currentUser: User | null;
}

export const Expenses: React.FC<Props> = ({ settings, currentUser }) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    const data = await StorageService.getExpenses();
    setExpenses(data.reverse());
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category) return;

    const newExpense: Expense = {
        id: crypto.randomUUID(),
        amount: parseFloat(amount),
        category,
        description,
        date: new Date(date).toISOString(),
        recordedBy: currentUser?.name || 'Unknown'
    };

    await StorageService.addExpense(newExpense);
    refreshData();
    setIsModalOpen(false);
    // Reset
    setAmount('');
    setCategory('');
    setDescription('');
  };

  const handleDelete = async (id: string) => {
      if (confirm("Delete this expense record?")) {
          await StorageService.deleteExpense(id);
          refreshData();
      }
  };

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Expense Tracker</h2>
            <p className="text-sm text-gray-500">Track operating costs for accurate profit calculation.</p>
        </div>
        <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
        >
            <Plus size={18} /> Add Expense
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="p-3 bg-red-100 text-red-600 rounded-xl">
                  <DollarSign size={24} />
              </div>
              <div>
                  <p className="text-sm text-gray-500 font-medium">Total Expenses</p>
                  <p className="text-2xl font-bold text-gray-800">{settings.currencySymbol}{totalExpenses.toLocaleString()}</p>
              </div>
          </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
              <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                          <th className="p-4 font-semibold text-gray-600">Date</th>
                          <th className="p-4 font-semibold text-gray-600">Category</th>
                          <th className="p-4 font-semibold text-gray-600">Description</th>
                          <th className="p-4 font-semibold text-gray-600">Recorded By</th>
                          <th className="p-4 font-semibold text-gray-600 text-right">Amount</th>
                          <th className="p-4 w-10"></th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                      {expenses.length === 0 ? (
                          <tr><td colSpan={6} className="p-8 text-center text-gray-400">No expenses recorded yet.</td></tr>
                      ) : (
                          expenses.map(exp => (
                              <tr key={exp.id} className="hover:bg-gray-50">
                                  <td className="p-4 text-sm text-gray-600">{new Date(exp.date).toLocaleDateString()}</td>
                                  <td className="p-4">
                                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-lg uppercase">{exp.category}</span>
                                  </td>
                                  <td className="p-4 text-sm text-gray-800">{exp.description || '-'}</td>
                                  <td className="p-4 text-sm text-gray-500">{exp.recordedBy}</td>
                                  <td className="p-4 text-right font-bold text-red-600">-{settings.currencySymbol}{exp.amount.toFixed(2)}</td>
                                  <td className="p-4">
                                      <button onClick={() => handleDelete(exp.id)} className="text-gray-400 hover:text-red-500 p-2"><Trash2 size={16}/></button>
                                  </td>
                              </tr>
                          ))
                      )}
                  </tbody>
              </table>
          </div>
      </div>

      {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-sm p-6 relative">
                  <h3 className="text-xl font-bold mb-4">Add Expense</h3>
                  <form onSubmit={handleAdd} className="space-y-4">
                      <div>
                          <label className="block text-sm font-medium mb-1">Date</label>
                          <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full p-2 border rounded-lg outline-none" />
                      </div>
                      <div>
                          <label className="block text-sm font-medium mb-1">Category</label>
                          <select required value={category} onChange={e => setCategory(e.target.value)} className="w-full p-2 border rounded-lg outline-none bg-white">
                              <option value="">Select Category...</option>
                              <option value="Rent">Rent</option>
                              <option value="Utilities">Utilities (Electric/Water)</option>
                              <option value="Salary">Staff Salary</option>
                              <option value="Maintenance">Maintenance/Repairs</option>
                              <option value="Supplies">Store Supplies/Packaging</option>
                              <option value="Tea/Snacks">Tea/Snacks</option>
                              <option value="Other">Other</option>
                          </select>
                      </div>
                      <div>
                          <label className="block text-sm font-medium mb-1">Amount</label>
                          <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">{settings.currencySymbol}</span>
                              <input type="number" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} className="w-full pl-8 p-2 border rounded-lg outline-none" placeholder="0.00" />
                          </div>
                      </div>
                      <div>
                          <label className="block text-sm font-medium mb-1">Description</label>
                          <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full p-2 border rounded-lg outline-none h-20 resize-none" placeholder="Details..." />
                      </div>
                      <div className="flex gap-2 pt-2">
                          <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 py-2 rounded-lg font-medium">Cancel</button>
                          <button type="submit" className="flex-1 bg-red-600 text-white py-2 rounded-lg font-medium hover:bg-red-700">Save</button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
