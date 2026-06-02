
import React, { useState, useEffect } from 'react';
import { Customer, AppSettings, ViewState } from '../types';
import * as StorageService from '../services/storageService';
import { Users, TrendingUp, Calendar, DollarSign, Package, AlertTriangle, Activity, Wallet, PieChart, CheckSquare, ScanLine, PlusCircle, ArrowRight, Stethoscope, Pill, ShoppingCart } from 'lucide-react';

interface Props {
  customers: Customer[];
  settings: AppSettings;
  onNavigate: (view: ViewState) => void;
}

export const Dashboard: React.FC<Props> = ({ customers, settings, onNavigate }) => {
  const [dailySales, setDailySales] = useState<any>({ revenue: 0, totalSales: 0, itemsSold: 0 });
  const [inventoryStats, setInventoryStats] = useState<any>({ totalValue: 0, lowStockItems: 0, totalItems: 0 });
  const [finance, setFinance] = useState<any>({ totalRevenue: 0, totalExpenses: 0, netProfit: 0 });
  const [pendingTasks, setPendingTasks] = useState(0);

  useEffect(() => {
      const fetchData = async () => {
          const [sales, inv, fin, tasks] = await Promise.all([
              StorageService.getDailySalesSummary(),
              StorageService.getInventorySummary(),
              StorageService.getFinancialSummary(),
              StorageService.getTasks()
          ]);
          setDailySales(sales);
          setInventoryStats(inv);
          setFinance(fin);
          setPendingTasks(tasks.filter(t => t.status !== 'completed').length);
      };
      fetchData();
  }, [customers]);
  
  const totalMarketDebt = customers.reduce((acc, c) => acc + (c.totalDebt || 0), 0);
  
  const today = new Date();
  const currentMonth = (today.getMonth() + 1).toString().padStart(2, '0');
  const currentDay = today.getDate().toString().padStart(2, '0');
  const todayStr = `${currentMonth}-${currentDay}`;
  const upcomingBirthdays = customers.filter(c => c.birthday && c.birthday.includes(todayStr));

  return (
    <div className="space-y-6 no-scrollbar pb-10">
      <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Clinic Dashboard</h2>
            <p className="text-sm text-gray-500">Practice Overview for {new Date().toLocaleDateString(undefined, { weekday: 'long' })}</p>
        </div>
        <div className="flex gap-2">
            <span className="hidden md:flex text-sm font-medium bg-teal-100 text-teal-800 px-3 py-1 rounded-full border border-teal-200 items-center gap-1">
                <Activity size={14} /> Practice Online
            </span>
        </div>
      </div>
      
      {/* Mobile Quick Actions Grid - Fixed and Redirected to Patients as requested */}
      <div className="grid grid-cols-2 gap-3 md:hidden">
          <button 
            type="button"
            onClick={() => onNavigate(ViewState.CUSTOMERS)} 
            className="bg-teal-600 text-white p-4 rounded-2xl shadow-lg flex flex-col justify-between h-32 active:scale-95 transition-transform relative overflow-hidden text-left z-10"
          >
              <Stethoscope size={32} className="opacity-80 pointer-events-none relative z-20" />
              <div className="relative z-20 pointer-events-none">
                  <p className="text-[10px] font-black opacity-80 uppercase tracking-tighter">Doctor Hub</p>
                  <p className="text-lg font-black leading-tight">New Consultation</p>
              </div>
              <Activity className="absolute -right-4 -bottom-4 text-teal-500 w-24 h-24 opacity-20 pointer-events-none z-10" />
          </button>
          
          <button 
            type="button"
            onClick={() => onNavigate(ViewState.POS)} 
            className="bg-blue-600 text-white p-4 rounded-2xl shadow-lg flex flex-col justify-between h-32 active:scale-95 transition-transform relative overflow-hidden text-left z-10"
          >
              <ShoppingCart size={32} className="opacity-80 pointer-events-none relative z-20" />
              <div className="relative z-20 pointer-events-none">
                  <p className="text-[10px] font-black opacity-80 uppercase tracking-tighter">Pharma Hub</p>
                  <p className="text-lg font-black leading-tight">Patient Billing</p>
              </div>
              <Pill className="absolute -right-4 -bottom-4 text-blue-500 w-24 h-24 opacity-20 pointer-events-none z-10" />
          </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center">
              <div>
                  <div className="flex items-center gap-2 mb-1 text-blue-600">
                      <DollarSign size={18} />
                      <p className="font-bold text-sm">Total Revenue</p>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">{settings.currencySymbol} {finance.totalRevenue.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-full text-blue-600"><TrendingUp size={24} /></div>
          </div>
          <button 
            type="button"
            onClick={() => onNavigate(ViewState.EXPENSES)} 
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center text-left hover:bg-slate-50 transition-colors"
          >
              <div>
                  <div className="flex items-center gap-2 mb-1 text-red-600">
                      <TrendingUp size={18} className="rotate-180"/>
                      <p className="font-bold text-sm">Clinic Expenses</p>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">{settings.currencySymbol} {finance.totalExpenses.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-red-50 rounded-full text-red-600"><Wallet size={24} /></div>
          </button>
          <div className={`bg-gradient-to-br p-6 rounded-2xl shadow-lg text-white flex flex-col justify-center ${finance.netProfit >= 0 ? 'from-teal-500 to-teal-700' : 'from-red-500 to-red-700'}`}>
              <div className="flex items-center gap-3 mb-1 opacity-90">
                  <PieChart size={20} />
                  <p className="font-medium text-sm">Net Income</p>
              </div>
              <p className="text-3xl font-bold tracking-tight">{settings.currencySymbol} {finance.netProfit.toLocaleString()}</p>
          </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="col-span-2 md:col-span-1 bg-blue-600 p-6 rounded-2xl shadow-lg text-white relative overflow-hidden">
            <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2 opacity-90">
                    <DollarSign size={18} />
                    <p className="font-medium text-sm">Today's Collection</p>
                </div>
                <p className="text-3xl font-bold">{settings.currencySymbol} {dailySales.revenue.toLocaleString()}</p>
            </div>
            <DollarSign className="absolute -right-4 -bottom-4 text-blue-500 w-24 h-24 opacity-20 rotate-12" />
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
             <p className="text-gray-500 text-[10px] font-black uppercase mb-1">Clinic Visits</p>
             <p className="text-2xl font-black text-gray-800">{dailySales.totalSales}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
             <p className="text-gray-500 text-[10px] font-black uppercase mb-1">Meds Dispensed</p>
             <p className="text-2xl font-black text-gray-800">{dailySales.itemsSold}</p>
        </div>
        <button 
            type="button"
            onClick={() => onNavigate(ViewState.CUSTOMERS)} 
            className="col-span-2 md:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-red-100 flex flex-col justify-center text-left hover:bg-red-50 transition-colors"
        >
            <p className="text-red-600 text-[10px] font-black mb-1 uppercase tracking-wide">Outstanding Payments</p>
            <p className="text-2xl font-black text-gray-800">{settings.currencySymbol} {totalMarketDebt.toLocaleString()}</p>
        </button>
      </div>
    </div>
  );
};
