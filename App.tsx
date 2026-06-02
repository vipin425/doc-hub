
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { CustomerManager } from './components/CustomerManager';
import { BillScanner } from './components/BillScanner';
import { OfferGenerator } from './components/OfferGenerator';
import { Dashboard } from './components/Dashboard';
import { Settings } from './components/Settings';
import { Inventory } from './components/Inventory';
import { POS } from './components/POS';
import { Reports } from './components/Reports';
import { ReviewManager } from './components/ReviewManager';
import { StaffManager } from './components/StaffManager';
import { Login } from './components/Login';
import { Expenses } from './components/Expenses';
import { Suppliers } from './components/Suppliers';
import { TaskManager } from './components/TaskManager';
import { Marketing } from './components/Marketing';
import { Guide } from './components/Guide';
import { SuperAdmin } from './components/SuperAdmin';
import { ConsultationRoom } from './components/ConsultationRoom';
import { Customer, ViewState, AppSettings, Product, User } from './types';
import * as StorageService from './services/storageService';
import { checkSubscriptionAccess } from './services/subscriptionService';
import { Lock, Crown, AlertCircle, Loader2 } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<AppSettings & { serverUrl?: string }>(StorageService.getSettings());
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const initApp = async () => {
        setIsSyncing(true);
        // 1. First sync with Hostinger server
        await StorageService.syncWithServer();
        // 2. Load from refreshed local storage
        refreshData();
        setIsSyncing(false);
        
        const storedUser = localStorage.getItem('smart_retail_current_user');
        if (storedUser) setCurrentUser(JSON.parse(storedUser));
    };
    initApp();
  }, []);

  const refreshData = () => {
    setCustomers(StorageService.getCustomers());
    setProducts(StorageService.getProducts());
    setSettings(StorageService.getSettings());
  };

  const handleLogin = (user: User) => {
      setCurrentUser(user);
      localStorage.setItem('smart_retail_current_user', JSON.stringify(user));
      setCurrentView(ViewState.DASHBOARD);
  };

  const handleLogout = () => {
      if (currentUser) StorageService.logCheckOut(currentUser.id);
      setCurrentUser(null);
      localStorage.removeItem('smart_retail_current_user');
  };

  const checkUserPermission = (view: ViewState) => {
      if (!currentUser) return false;
      if (currentUser.role === 'SUPER_ADMIN') return true;
      return currentUser.permissions?.includes(view);
  };

  const renderContent = () => {
    if (!currentUser) return null;
    
    if (isSyncing) return (
        <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-400">
            <Loader2 className="animate-spin" size={48} />
            <p className="font-black uppercase text-[10px] tracking-widest">Updating local database...</p>
        </div>
    );

    if (!checkUserPermission(currentView)) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <div className="bg-red-50 text-red-600 p-10 rounded-[3rem] border border-red-100 max-w-md">
                    <div className="w-20 h-20 bg-red-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
                        <AlertCircle size={40} />
                    </div>
                    <h3 className="text-2xl font-black mb-3 uppercase tracking-tight">Access Restricted</h3>
                    <p className="text-red-500 font-medium opacity-80">Your staff account does not have permission to access the "{currentView}" module.</p>
                    <p className="text-xs mt-6 text-red-400">Contact your administrator to request access.</p>
                </div>
            </div>
        );
    }

    if (!checkSubscriptionAccess(settings.subscription, currentView, settings.planConfig)) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-4">
                <div className="bg-white rounded-[3rem] shadow-2xl p-10 max-w-md text-center border border-slate-100 relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-amber-400 to-orange-500"></div>
                    <div className="w-24 h-24 bg-amber-50 text-amber-600 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-inner group-hover:scale-110 transition-transform">
                        <Crown size={48} />
                    </div>
                    <h2 className="text-3xl font-black text-slate-800 mb-3 tracking-tight">Upgrade Required</h2>
                    <p className="text-slate-500 mb-8 font-medium">
                        The <span className="text-slate-900 font-bold underline decoration-amber-400 decoration-2">{currentView}</span> module is exclusive to high-tier plans.
                    </p>
                    <button onClick={() => setCurrentView(ViewState.SUPER_ADMIN)} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-black transition-all">Check Pricing Plans</button>
                </div>
            </div>
        );
    }

    switch (currentView) {
      case ViewState.DASHBOARD: return <Dashboard customers={customers} settings={settings} onNavigate={setCurrentView} />;
      case ViewState.CUSTOMERS: return <CustomerManager customers={customers} onUpdate={refreshData} settings={settings} />;
      case ViewState.CONSULTATION: return <ConsultationRoom customers={customers} onUpdate={refreshData} settings={settings} onNavigate={setCurrentView} />;
      case ViewState.POS: return <POS customers={customers} products={products} onUpdate={refreshData} settings={settings} />;
      case ViewState.INVENTORY: return <Inventory products={products} onUpdate={refreshData} settings={settings} />;
      case ViewState.SCAN_BILL: return <BillScanner customers={customers} onUpdate={refreshData} settings={settings} />;
      case ViewState.OFFER_MAKER: return <OfferGenerator customers={customers} settings={settings} />;
      case ViewState.REVIEW_MANAGER: return <ReviewManager settings={settings} />;
      case ViewState.REPORTS: return <Reports settings={settings} />;
      case ViewState.SETTINGS: return <Settings settings={settings} onUpdate={refreshData} />;
      case ViewState.STAFF: return <StaffManager />;
      case ViewState.EXPENSES: return <Expenses settings={settings} currentUser={currentUser} />;
      case ViewState.SUPPLIERS: return <Suppliers />;
      case ViewState.TASKS: return <TaskManager currentUser={currentUser} />;
      case ViewState.MARKETING: return <Marketing customers={customers} products={products} settings={settings} />;
      case ViewState.GUIDE: return <Guide />;
      case ViewState.SUPER_ADMIN: return <SuperAdmin settings={settings} onUpdate={refreshData} />;
      default: return <Dashboard customers={customers} settings={settings} onNavigate={setCurrentView} />;
    }
  };

  if (!currentUser) return <Login onLogin={handleLogin} settings={settings} />;

  return (
    <Layout 
        currentView={currentView} 
        setView={setCurrentView} 
        settings={settings} 
        currentUser={currentUser}
        onLogout={handleLogout}
    >
      {renderContent()}
    </Layout>
  );
}
