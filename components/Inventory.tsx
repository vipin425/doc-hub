
import React, { useState, useRef, useEffect } from 'react';
import { Product, AppSettings, Supplier } from '../types';
import * as StorageService from '../services/storageService';
import { Plus, Search, Edit, Trash2, Package, AlertTriangle, X, Filter, Upload, FileSpreadsheet, RefreshCcw, CheckSquare, Square, ScanLine, Truck, DollarSign, MoreVertical, Download } from 'lucide-react';

interface Props {
  products: Product[];
  onUpdate: () => void;
  settings: AppSettings;
}

export const Inventory: React.FC<Props> = ({ products, onUpdate, settings }) => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStockAdjModalOpen, setIsStockAdjModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'low_stock'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Form State
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pBarcode, setPBarcode] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pCostPrice, setPCostPrice] = useState(''); 
  const [pStock, setPStock] = useState('');
  const [pCategory, setPCategory] = useState('');
  const [pLowThreshold, setPLowThreshold] = useState('5');
  const [pSupplier, setPSupplier] = useState('');

  // Stock Adjustment Form
  const [adjProductId, setAdjProductId] = useState<string | null>(null);
  const [adjQty, setAdjQty] = useState('');
  const [adjType, setAdjType] = useState<'add' | 'remove'>('add');
  const [adjReason, setAdjReason] = useState('restock');
  const [adjNote, setAdjNote] = useState('');

  // CSV
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvContent, setCsvContent] = useState('');

  useEffect(() => {
      const fetchSuppliers = async () => {
          const data = await StorageService.getSuppliers();
          setSuppliers(data);
      };
      fetchSuppliers();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setPName('');
    setPSku('');
    setPBarcode('');
    setPPrice('');
    setPCostPrice('');
    setPStock('');
    setPCategory('');
    setPLowThreshold('5');
    setPSupplier('');
  };

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setPName(product.name || '');
    setPSku(product.sku || '');
    setPBarcode(product.barcode || '');
    setPPrice(product.price?.toString() || '0');
    setPCostPrice(product.costPrice?.toString() || '');
    setPStock(product.stock?.toString() || '0');
    setPCategory(product.category || 'General');
    setPLowThreshold(product.lowStockThreshold?.toString() || '5');
    setPSupplier(product.supplierId || '');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this product?')) {
      await StorageService.deleteProduct(id);
      onUpdate();
      if (selectedIds.has(id)) {
        const newSet = new Set(selectedIds);
        newSet.delete(id);
        setSelectedIds(newSet);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName) return;

    // FIX: Robust numeric parsing to prevent NaN corruption
    const parsedPrice = parseFloat(pPrice);
    const parsedCost = parseFloat(pCostPrice);
    const parsedStock = parseInt(pStock);
    const parsedThreshold = parseInt(pLowThreshold);

    const productData = {
      name: pName.trim(),
      sku: pSku.trim() || `SKU-${Date.now()}`,
      barcode: pBarcode.trim(),
      price: isNaN(parsedPrice) ? 0 : parsedPrice,
      costPrice: isNaN(parsedCost) ? undefined : parsedCost,
      stock: isNaN(parsedStock) ? 0 : parsedStock,
      category: pCategory.trim() || 'General',
      lowStockThreshold: isNaN(parsedThreshold) ? 5 : parsedThreshold,
      supplierId: pSupplier || undefined
    };

    if (editingId) {
      await StorageService.updateProduct({ ...productData, id: editingId });
    } else {
      await StorageService.addProduct({ ...productData, id: crypto.randomUUID() });
    }

    onUpdate();
    setIsModalOpen(false);
    resetForm();
  };

  const openStockAdjustment = (product: Product) => {
    setAdjProductId(product.id);
    setAdjQty('');
    setAdjReason('restock');
    setAdjNote('');
    setIsStockAdjModalOpen(true);
  };

  const handleStockAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjProductId) return;
    
    const qty = parseInt(adjQty);
    if (isNaN(qty) || qty === 0) return;
    
    const finalQty = adjType === 'add' ? qty : -qty;
    await StorageService.updateStock(adjProductId, finalQty);
    onUpdate();
    setIsStockAdjModalOpen(false);
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(p => p.id)));
  };

  const handleBatchDelete = async () => {
      if (confirm(`Delete ${selectedIds.size} products?`)) {
          for (const id of selectedIds) {
              await StorageService.deleteProduct(id);
          }
          setSelectedIds(new Set());
          onUpdate();
      }
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (evt) => setCsvContent(evt.target?.result as string);
        reader.readAsText(file);
    }
  };

  const downloadSampleCsv = () => {
      const header = "Name,Price,Stock,Category,SKU,Barcode\n";
      const sample = "Medicine,500,10,Pharma,MED-001,12345678\nBandage,120,5,Surgical,SRG-002,87654321";
      const blob = new Blob([header + sample], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'inventory_template.csv';
      a.click();
      window.URL.revokeObjectURL(url);
  };

  const processCsvImport = async () => {
    if (!csvContent) return;
    const lines = csvContent.split(/\r?\n/);
    const newProducts: Product[] = [];
    let startIdx = 0;
    if (lines[0].toLowerCase().includes('name')) startIdx = 1;

    for (let i = startIdx; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cols = line.split(',').map(c => c.trim());
        if (cols.length < 3) continue; 

        newProducts.push({
            id: crypto.randomUUID(),
            name: cols[0],
            price: parseFloat(cols[1]) || 0,
            stock: parseInt(cols[2]) || 0,
            category: cols[3] || 'General',
            sku: cols[4] || `SKU-${Date.now()}-${i}`,
            barcode: cols[5] || '',
            lowStockThreshold: 5,
            costPrice: undefined 
        });
    }

    await StorageService.addProductsBulk(newProducts);
    onUpdate();
    setIsImportModalOpen(false);
    setCsvContent('');
  };

  const filtered = products.filter(p => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(term) || 
                          p.sku.toLowerCase().includes(term) ||
                          (p.barcode && p.barcode.toLowerCase().includes(term)) ||
                          p.category.toLowerCase().includes(term);
    
    if (filterType === 'low_stock') {
        return matchesSearch && (p.stock || 0) <= (p.lowStockThreshold || 5);
    }
    return matchesSearch;
  });

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Inventory</h2>
            <p className="text-sm text-gray-500">Manage stock and prices.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
            <button onClick={() => setIsImportModalOpen(true)} className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-lg flex items-center gap-2 transition-all flex-1 sm:flex-none justify-center"><Upload size={18} /><span>Import</span></button>
            <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="bg-gray-900 hover:bg-black text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg transition-all flex-1 sm:flex-none justify-center"><Plus size={18} /><span>Add</span></button>
        </div>
      </div>

      {selectedIds.size > 0 && (
          <div className="bg-blue-50 border border-blue-200 p-3 rounded-xl flex items-center justify-between animate-in slide-in-from-top-2">
              <span className="text-blue-800 font-medium px-2">{selectedIds.size} selected</span>
              <div className="flex gap-2">
                  <button onClick={handleBatchDelete} className="text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors"><Trash2 size={16} /> Delete</button>
                  <button onClick={() => setSelectedIds(new Set())} className="text-gray-600 hover:bg-gray-200 px-3 py-1.5 rounded-lg text-sm transition-colors">Cancel</button>
              </div>
          </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4">
          <div className="bg-white p-3 rounded-xl border border-gray-200 flex gap-2 flex-1 shadow-sm">
            <Search className="text-gray-400" size={20} />
            <input type="text" placeholder="Search items..." className="flex-1 outline-none" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        <div className="flex bg-white p-1 rounded-xl border border-gray-200 shadow-sm shrink-0">
            <button onClick={() => setFilterType('all')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filterType === 'all' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>All Items</button>
            <button onClick={() => setFilterType('low_stock')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${filterType === 'low_stock' ? 'bg-red-50 text-red-600' : 'text-gray-500 hover:text-gray-700'}`}><AlertTriangle size={14} /> Low Stock</button>
        </div>
      </div>

      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-sm font-semibold text-gray-500 uppercase tracking-wider">
                <th className="p-4 w-10"><button onClick={toggleSelectAll} className="text-gray-400 hover:text-gray-600">{selectedIds.size === filtered.length && filtered.length > 0 ? <CheckSquare size={20} /> : <Square size={20} />}</button></th>
                <th className="p-4">Product Info</th>
                <th className="p-4">Category</th>
                <th className="p-4">Cost / Price</th>
                <th className="p-4">Stock Level</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="p-12 text-center text-gray-400"><Package size={48} className="mx-auto mb-3 opacity-20" />No products found.</td></tr>
              ) : (
                filtered.map(product => {
                  const isLow = (product.stock || 0) <= (product.lowStockThreshold || 5);
                  return (
                    <tr key={product.id} className={`hover:bg-gray-50 transition-colors ${selectedIds.has(product.id) ? 'bg-blue-50/30' : ''}`}>
                        <td className="p-4">
                            <button onClick={() => toggleSelect(product.id)} className={`${selectedIds.has(product.id) ? 'text-blue-600' : 'text-gray-300'}`}>{selectedIds.has(product.id) ? <CheckSquare size={20} /> : <Square size={20} />}</button>
                        </td>
                        <td className="p-4">
                            <div className="font-medium text-gray-800">{product.name}</div>
                            <div className="flex gap-2 text-xs text-gray-400 font-mono mt-0.5">
                                <span>SKU: {product.sku}</span>
                                {product.barcode && <span className="flex items-center gap-1"><ScanLine size={10} /> {product.barcode}</span>}
                            </div>
                        </td>
                        <td className="p-4 text-sm text-gray-600"><span className="px-2 py-1 bg-gray-100 rounded-lg text-xs font-bold text-gray-500 uppercase tracking-wide">{product.category}</span></td>
                        <td className="p-4 text-sm">
                            <div className="text-gray-800 font-bold">{settings.currencySymbol}{(product.price || 0).toFixed(2)}</div>
                            <div className="text-xs text-gray-400">Cost: {product.costPrice !== undefined ? `${settings.currencySymbol}${product.costPrice}` : 'N/A'}</div>
                        </td>
                        <td className="p-4">
                        <div className={`flex items-center gap-2 ${isLow ? 'text-red-600 font-bold' : 'text-green-600'}`}>
                            <Package size={16} />{product.stock || 0}{isLow && <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded border border-red-200">LOW</span>}
                        </div>
                        </td>
                        <td className="p-4 text-right">
                        <div className="flex justify-end gap-2">
                            <button onClick={() => openStockAdjustment(product)} className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg tooltip" title="Adjust Stock"><RefreshCcw size={16} /></button>
                            <button onClick={() => handleEdit(product)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Edit Product"><Edit size={16} /></button>
                            <button onClick={() => handleDelete(product.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Delete"><Trash2 size={16} /></button>
                        </div>
                        </td>
                    </tr>
                )})
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="md:hidden space-y-3 pb-10">
          {filtered.length === 0 ? (
              <div className="p-8 text-center text-gray-400 bg-white rounded-xl border border-gray-100">
                  <Package size={32} className="mx-auto mb-2 opacity-20" />
                  No products found.
              </div>
          ) : (
              filtered.map(product => {
                  const isLow = (product.stock || 0) <= (product.lowStockThreshold || 5);
                  const isSelected = selectedIds.has(product.id);
                  return (
                      <div key={product.id} className={`bg-white p-4 rounded-xl border shadow-sm transition-colors ${isSelected ? 'border-blue-400 bg-blue-50/20' : 'border-gray-200'}`}>
                          <div className="flex justify-between items-start mb-2">
                              <div className="flex items-start gap-3">
                                  <button onClick={() => toggleSelect(product.id)} className={`mt-1 ${isSelected ? 'text-blue-600' : 'text-gray-300'}`}>
                                      {isSelected ? <CheckSquare size={20} /> : <Square size={20} />}
                                  </button>
                                  <div>
                                      <h3 className="font-bold text-gray-900 line-clamp-1">{product.name}</h3>
                                      <p className="text-xs text-gray-500 font-mono">{product.sku}</p>
                                  </div>
                              </div>
                              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded uppercase">{product.category}</span>
                          </div>
                          
                          <div className="flex justify-between items-end border-t border-gray-100 pt-3 mt-2">
                              <div>
                                  <p className="text-xs text-gray-400">Price</p>
                                  <p className="font-bold text-gray-900 text-lg">{settings.currencySymbol}{product.price || 0}</p>
                              </div>
                              
                              <div className="text-right">
                                  <p className="text-xs text-gray-400 mb-1">Stock</p>
                                  <div className={`flex items-center justify-end gap-1 ${isLow ? 'text-red-600 font-bold' : 'text-green-600 font-medium'}`}>
                                      <Package size={14} /> {product.stock || 0}
                                  </div>
                              </div>
                          </div>

                          <div className="flex gap-2 mt-3 pt-2 border-t border-gray-100">
                              <button onClick={() => openStockAdjustment(product)} className="flex-1 py-2 bg-purple-50 text-purple-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1">
                                  <RefreshCcw size={14}/> Stock
                              </button>
                              <button onClick={() => handleEdit(product)} className="flex-1 py-2 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1">
                                  <Edit size={14}/> Edit
                              </button>
                              <button onClick={() => handleDelete(product.id)} className="flex-1 py-2 bg-red-50 text-red-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1">
                                  <Trash2 size={14}/> Del
                              </button>
                          </div>
                      </div>
                  );
              })
          )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 relative animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24} /></button>
            <h3 className="text-xl font-bold mb-4">{editingId ? 'Edit Product' : 'New Product'}</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                <input required value={pName} onChange={e => setPName(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
                    <input value={pSku} onChange={e => setPSku(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <input value={pCategory} onChange={e => setPCategory(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
                 </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1"><ScanLine size={14}/> Barcode</label>
                <input value={pBarcode} onChange={e => setPBarcode(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none font-mono" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price</label>
                  <div className="relative">
                     <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{settings.currencySymbol}</span>
                     <input type="number" step="0.01" required value={pPrice} onChange={e => setPPrice(e.target.value)} className="w-full pl-8 p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 text-gray-500">Cost Price</label>
                  <div className="relative">
                     <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{settings.currencySymbol}</span>
                     <input type="number" step="0.01" value={pCostPrice} onChange={e => setPCostPrice(e.target.value)} className="w-full pl-8 p-2 border rounded-lg focus:ring-2 focus:ring-gray-300 outline-none bg-gray-50" placeholder="Optional" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock Qty</label>
                  <input type="number" required value={pStock} onChange={e => setPStock(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Low Alert</label>
                  <input type="number" value={pLowThreshold} onChange={e => setPLowThreshold(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="5" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1"><Truck size={14}/> Supplier</label>
                <select value={pSupplier} onChange={e => setPSupplier(e.target.value)} className="w-full p-2 border rounded-lg outline-none bg-white">
                    <option value="">No Supplier Selected</option>
                    {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
              </div>

              <button type="submit" className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition-colors mt-2">Save Product</button>
            </form>
          </div>
        </div>
      )}

      {isStockAdjModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 relative animate-in fade-in zoom-in duration-200">
                <button onClick={() => setIsStockAdjModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24} /></button>
                <h3 className="text-lg font-bold mb-4">Adjust Stock Level</h3>
                <form onSubmit={handleStockAdjustment} className="space-y-4">
                    <div className="flex bg-gray-100 p-1 rounded-lg">
                        <button type="button" onClick={() => setAdjType('add')} className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${adjType === 'add' ? 'bg-white shadow text-green-600' : 'text-gray-500'}`}>Add Stock</button>
                        <button type="button" onClick={() => setAdjType('remove')} className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${adjType === 'remove' ? 'bg-white shadow text-red-600' : 'text-gray-500'}`}>Remove Stock</button>
                    </div>
                    <input type="number" min="1" required value={adjQty} onChange={e => setAdjQty(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none" placeholder="Quantity" />
                    <select value={adjReason} onChange={e => setAdjReason(e.target.value)} className="w-full p-2 border rounded-lg outline-none bg-white"><option value="restock">Restock</option><option value="damage">Damage</option></select>
                    <input value={adjNote} onChange={e => setAdjNote(e.target.value)} className="w-full p-2 border rounded-lg outline-none" placeholder="Note" />
                    <button type="submit" className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold">Update Stock</button>
                </form>
            </div>
        </div>
      )}
      
      {isImportModalOpen && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6 relative animate-in fade-in zoom-in duration-200">
                <button onClick={() => setIsImportModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24} /></button>
                <h3 className="text-xl font-bold mb-2">Bulk Import</h3>
                
                <div className="mb-4">
                    <button onClick={downloadSampleCsv} className="text-blue-600 text-xs font-bold hover:underline flex items-center gap-1 mb-2">
                        <Download size={12}/> Download CSV Template
                    </button>
                    <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:bg-gray-50 transition-colors">
                        <Upload className="mx-auto text-blue-500 mb-2" size={32} />
                        <span className="text-gray-600 text-sm">Click to upload .csv file</span>
                        <input type="file" ref={fileInputRef} accept=".csv" onChange={handleCsvUpload} className="hidden" />
                    </div>
                </div>

                <div className="flex gap-2 mt-4"><button onClick={() => setIsImportModalOpen(false)} className="flex-1 bg-gray-100 py-3 rounded-xl font-medium">Cancel</button><button onClick={processCsvImport} disabled={!csvContent} className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold">Import Products</button></div>
            </div>
          </div>
      )}
    </div>
  );
};
