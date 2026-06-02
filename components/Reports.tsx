
import React from 'react';
import { AppSettings } from '../types';
import * as StorageService from '../services/storageService';
import { Download, FileText, AlertTriangle, Users, TrendingUp, Package, Wallet } from 'lucide-react';

interface Props {
  settings: AppSettings;
}

export const Reports: React.FC<Props> = ({ settings }) => {
  
  const downloadCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      alert("No data available for this report.");
      return;
    }
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','), 
      ...data.map(row => 
        headers.map(fieldName => {
          const val = row[fieldName] !== undefined ? row[fieldName] : '';
          return JSON.stringify(val); 
        }).join(',')
      )
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const reports = [
    {
      title: "Daily Sales Summary",
      description: "Aggregated totals for today's sales.",
      icon: TrendingUp,
      color: "bg-blue-100 text-blue-600",
      action: async () => downloadCSV(await StorageService.getDailySalesSummaryReport(), 'Daily_Sales_Summary')
    },
    {
      title: "Outstanding Udhaar (Credit)",
      description: "List of all customers with pending debt.",
      icon: Wallet,
      color: "bg-orange-100 text-orange-600",
      action: async () => downloadCSV(await StorageService.getUdhaarReport(), 'Udhaar_Report')
    },
    {
      title: "Daily Sales Detail",
      description: "Line-by-line breakdown of items sold.",
      icon: FileText,
      color: "bg-indigo-100 text-indigo-600",
      action: async () => downloadCSV(await StorageService.getDailySalesDetailReport(), 'Daily_Sales_Detail')
    },
    {
      title: "Daily Stock Report",
      description: "Current inventory levels and valuation.",
      icon: Package,
      color: "bg-green-100 text-green-600",
      action: async () => downloadCSV(await StorageService.getDailyStockReport(), 'Daily_Stock_Report')
    },
    {
      title: "Low Stock Alert",
      description: "Products below minimum threshold.",
      icon: AlertTriangle,
      color: "bg-red-100 text-red-600",
      action: async () => downloadCSV(await StorageService.getLowStockReport(), 'Low_Stock_Report')
    },
    {
      title: "All Customers",
      description: "Database export with debt and points.",
      icon: Users,
      color: "bg-gray-100 text-gray-600",
      action: async () => downloadCSV(await StorageService.getAllCustomersReport(), 'All_Customers_Report')
    }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Reports Center</h2>
        <p className="text-gray-500">Generate CSV reports for business analysis.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reports.map((report, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex items-start gap-4">
            <div className={`p-4 rounded-xl ${report.color}`}>
              <report.icon size={24} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-800 mb-1">{report.title}</h3>
              <p className="text-sm text-gray-500 mb-4">{report.description}</p>
              <button 
                onClick={report.action}
                className="text-sm font-semibold bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-black transition-colors flex items-center gap-2"
              >
                <Download size={16} /> Download CSV
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
