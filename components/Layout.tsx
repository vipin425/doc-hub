
import React, { useState, useMemo, useEffect } from 'react';
import { ViewState, AppSettings, User } from '../types';
import { 
  LayoutDashboard, Users, ScanLine, MessageSquareQuote, Settings, 
  Package, FileBarChart, Star, LogOut, 
  ShieldCheck, DollarSign, Truck, CheckSquare, Megaphone, 
  HelpCircle, Lock, Stethoscope, 
  ShoppingCart, Zap, LayoutGrid, Layers, Cloud, CloudOff, Globe
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentView: ViewState;
  setView: (view: ViewState) => void;
  settings: AppSettings & { serverUrl?: string };
  currentUser: User | null;
  onLogout: () => void;
}

type WorkspaceId = 'DOCTOR' | 'PHARMACY' | 'GROWTH' | 'OPERATIONS' | 'SYSTEM';

export const Layout: React.FC<LayoutProps> = ({ children, currentView, setView, settings, currentUser, onLogout }) => {
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('DOCTOR');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const triggerAdminPrompt = () => {
    const pin = prompt("🔐 Enter Admin Access Key:");
    if (pin === '1234') {
        setActiveWorkspace('SYSTEM');
        setView(ViewState.SUPER_ADMIN);
    } else if (pin !== null) {
        alert("Access Denied.");
    }
  };

  // Hidden Shortcut Logic
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isControl = e.ctrlKey || e.metaKey;
      const isA = e.key.toLowerCase() === 'a';

      if (isControl && isA) {
          const activeEl = document.activeElement as HTMLElement;
          const isTargetField = activeEl && (
              activeEl.id === 'username-input' || 
              activeEl.id === 'shop-name-input'
          );

          if (isTargetField) {
              e.preventDefault();
              e.stopPropagation();
              triggerAdminPrompt();
          }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [setView]);

  const workspaces = [
    { 
      id: 'DOCTOR' as WorkspaceId, label: 'Doctor', icon: Stethoscope, color: 'teal',
      items: [
        { id: ViewState.CUSTOMERS, icon: Users, label: 'Patients' },
        { id: ViewState.CONSULTATION, icon: Stethoscope, label: 'Consultation' },
        { id: ViewState.SCAN_BILL, icon: ScanLine, label: 'Digitizer' },
      ]
    },
    { 
      id: 'PHARMACY' as WorkspaceId, label: 'Pharmacy', icon: ShoppingCart, color: 'blue',
      items: [
        { id: ViewState.POS, icon: ShoppingCart, label: 'Billing' },
        { id: ViewState.INVENTORY, icon: Package, label: 'Pharmacy Stock' },
        { id: ViewState.SUPPLIERS, icon: Truck, label: 'Drug Vendors' },
      ]
    },
    { 
      id: 'GROWTH' as WorkspaceId, label: 'Growth', icon: Zap, color: 'orange',
      items: [
        { id: ViewState.OFFER_MAKER, icon: MessageSquareQuote, label: 'CRM Tips' },
        { id: ViewState.MARKETING, icon: Megaphone, label: 'Campaigns' },
        { id: ViewState.REVIEW_MANAGER, icon: Star, label: 'Google Reviews' },
      ]
    },
    { 
      id: 'OPERATIONS' as WorkspaceId, label: 'Ops', icon: Layers, color: 'slate',
      items: [
        { id: ViewState.DASHBOARD, icon: LayoutDashboard, label: 'Analytics' },
        { id: ViewState.REPORTS, icon: FileBarChart, label: 'Exports' },
        { id: ViewState.TASKS, icon: CheckSquare, label: 'Daily Tasks' },
        { id: ViewState.EXPENSES, icon: DollarSign, label: 'Clinic Costs' },
      ]
    },
    { 
      id: 'SYSTEM' as WorkspaceId, label: 'System', icon: Settings, color: 'gray',
      items: [
        { id: ViewState.STAFF, icon: ShieldCheck, label: 'Staff Hub' },
        { id: ViewState.SETTINGS, icon: Settings, label: 'Settings' },
        { id: ViewState.GUIDE, icon: HelpCircle, label: 'User Manual' },
      ]
    }
  ];

  const activeWorkspaceData = useMemo(() => 
    workspaces.find(w => w.id === activeWorkspace) || workspaces[0],
    [activeWorkspace]
  );

  const handleNavClick = (view: ViewState) => {
    setView(view);
    setIsMobileMenuOpen(false);
  };

  const getWorkspaceBg = (wId: WorkspaceId) => {
    switch(wId) {
        case 'DOCTOR': return 'bg-teal-600';
        case 'PHARMACY': return 'bg-blue-600';
        case 'GROWTH': return 'bg-orange-600';
        case 'OPERATIONS': return 'bg-slate-800';
        default: return 'bg-gray-600';
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden no-scrollbar">
      <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-2 flex items-center justify-between z-40 shrink-0 h-12 md:h-16 shadow-sm">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 md:w-10 md:h-10 ${getWorkspaceBg(activeWorkspace)} rounded-xl flex items-center justify-center text-white shadow-lg transition-all duration-500`}>
            {activeWorkspaceData.icon && <activeWorkspaceData.icon size={18} />}
          </div>
          <div className="min-w-0">
            <h1 className="text-[10px] md:text-sm font-black text-slate-800 tracking-tight uppercase leading-none truncate">{settings.shopName}</h1>
            <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{activeWorkspace}</span>
                {settings.serverUrl ? (
                    <div className="flex items-center gap-1 text-[8px] text-green-500 font-black uppercase">
                        <Cloud size={10} className="animate-pulse" /> Hosted
                    </div>
                ) : (
                    <div className="flex items-center gap-1 text-[8px] text-orange-400 font-black uppercase">
                        <CloudOff size={10} /> Local
                    </div>
                )}
            </div>
          </div>
        </div>
        
        <button onClick={onLogout} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors">
            <LogOut size={18} />
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Side Rail */}
        <aside className="hidden md:flex flex-col w-20 bg-slate-900 z-50 shrink-0 items-center py-6 gap-6">
            {workspaces.map(w => (
                <button
                    key={w.id}
                    onClick={() => setActiveWorkspace(w.id)}
                    className={`relative flex flex-col items-center gap-1 transition-all ${activeWorkspace === w.id ? 'opacity-100' : 'opacity-40 hover:opacity-100'}`}
                >
                    {activeWorkspace === w.id && <div className={`absolute -left-4 top-1/2 -translate-y-1/2 w-1.5 h-8 ${getWorkspaceBg(w.id)} rounded-r-full shadow-xl`}></div>}
                    <div className={`p-3 rounded-2xl transition-all duration-300 ${activeWorkspace === w.id ? `${getWorkspaceBg(w.id)} text-white shadow-xl scale-110` : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
                        <w.icon size={22} />
                    </div>
                    <span className="text-[8px] font-black uppercase text-white mt-1">{w.label}</span>
                </button>
            ))}
        </aside>

        {/* Panel */}
        <aside className="hidden md:flex flex-col w-56 bg-white border-r border-slate-200 z-10 overflow-y-auto no-scrollbar shrink-0 px-3 py-6">
            <h3 className="px-4 text-[9px] font-black text-slate-400 uppercase tracking-widest mb-6">Workspace Hub</h3>
            <div className="space-y-1">
                {activeWorkspaceData.items.map(item => {
                    const isVisible = currentUser?.role === 'SUPER_ADMIN' || currentUser?.permissions?.includes(item.id);
                    if (!isVisible) return null;
                    const isActive = currentView === item.id;
                    return (
                        <button
                            key={item.id}
                            onClick={() => handleNavClick(item.id)}
                            className={`flex items-center gap-3 w-full px-4 py-3 rounded-2xl transition-all text-left ${isActive ? `${getWorkspaceBg(activeWorkspace)} text-white shadow-lg font-bold` : 'text-slate-600 hover:bg-slate-50'}`}
                        >
                            <item.icon size={18} strokeWidth={isActive ? 3 : 2} />
                            <span className="text-sm">{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </aside>

        <main className="flex-1 overflow-y-auto no-scrollbar bg-slate-50/50 p-4 md:p-8 pb-24 md:pb-8">
            <div className="max-w-7xl mx-auto h-full animate-in fade-in duration-500">
                {children}
            </div>
        </main>
      </div>

      {/* Mobile Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-between md:hidden z-50 shadow-2xl backdrop-blur-xl bg-white/95">
        {[
            { id: ViewState.DASHBOARD, icon: LayoutDashboard, label: 'Home' },
            { id: ViewState.CONSULTATION, icon: Stethoscope, label: 'Doc' },
            { id: ViewState.POS, icon: ShoppingCart, label: 'Bill' },
            { id: ViewState.CUSTOMERS, icon: Users, label: 'Patients' },
        ].map((item) => (
            <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`flex flex-col items-center justify-center p-1 transition-all ${currentView === item.id ? 'text-teal-600 scale-110' : 'text-slate-400 opacity-60'}`}
            >
                <item.icon size={22} strokeWidth={currentView === item.id ? 3 : 2} />
                <span className="text-[8px] font-black mt-1 uppercase">{item.label}</span>
            </button>
        ))}
        <button onClick={() => setIsMobileMenuOpen(true)} className="flex flex-col items-center justify-center p-1 text-slate-400 opacity-60">
            <LayoutGrid size={22} />
            <span className="text-[8px] font-black mt-1 uppercase">Hub</span>
        </button>
      </nav>

      {/* Mobile Hub Drawer */}
      {isMobileMenuOpen && (
          <div className="fixed inset-0 z-[60] md:hidden">
              <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>
              <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[2.5rem] p-6 max-h-[85vh] overflow-y-auto no-scrollbar animate-in slide-in-from-bottom-full transition-transform pb-20">
                  <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-8"></div>
                  <div className="space-y-8">
                      {workspaces.map(w => (
                        <div key={w.id}>
                          <h3 className="text-[10px] font-black uppercase tracking-widest px-2 mb-4 flex items-center gap-2 opacity-50"><w.icon size={14}/> {w.label} Modules</h3>
                          <div className="grid grid-cols-2 gap-3">
                              {w.items.map(item => {
                                  const isVisible = currentUser?.role === 'SUPER_ADMIN' || currentUser?.permissions?.includes(item.id);
                                  if (!isVisible) return null;
                                  const isActive = currentView === item.id;
                                  return (
                                      <button
                                          key={item.id}
                                          onClick={() => handleNavClick(item.id)}
                                          className={`flex items-center justify-start p-4 rounded-2xl border transition-all ${isActive ? `${getWorkspaceBg(w.id)} text-white shadow-xl` : 'bg-slate-50 border-slate-100 text-slate-700'}`}
                                      >
                                          <item.icon size={18} className="mr-3" />
                                          <span className="text-[10px] font-bold uppercase">{item.label}</span>
                                      </button>
                                  );
                              })}
                          </div>
                        </div>
                      ))}
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
