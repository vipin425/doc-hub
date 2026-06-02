
import React, { useState } from 'react';
import { 
  LayoutDashboard, ShoppingCart, Package, Users, CheckSquare, 
  Megaphone, DollarSign, Truck, FileBarChart, ScanLine, 
  MessageSquareQuote, Star, ShieldCheck, Settings, BookOpen, ChevronRight, ChevronDown 
} from 'lucide-react';

export const Guide: React.FC = () => {
  const [activeSection, setActiveSection] = useState<string>('intro');

  const sections = [
    { id: 'intro', title: 'Getting Started', icon: BookOpen },
    { id: 'dashboard', title: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', title: 'Visits & Billing', icon: ShoppingCart },
    { id: 'inventory', title: 'Pharmacy & Stock', icon: Package },
    { id: 'customers', title: 'Patients & History', icon: Users },
    { id: 'marketing', title: 'Patient Marketing', icon: Megaphone },
    { id: 'tasks', title: 'Staff Tasks', icon: CheckSquare },
    { id: 'finance', title: 'Expenses & Suppliers', icon: DollarSign },
    { id: 'ai', title: 'AI Assistant', icon: ScanLine },
    { id: 'settings', title: 'Settings & Backup', icon: Settings },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'intro':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Welcome to Clinic OS</h2>
            <p className="text-gray-600">
              This application is an all-in-one solution for managing your medical practice. 
              It is designed for Dentists, Physiotherapists, and other practitioners to manage patient visits, billing, pharmacy stock, and marketing.
            </p>
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <h3 className="font-bold text-blue-800 mb-2">Key Highlights</h3>
              <ul className="list-disc list-inside space-y-1 text-sm text-blue-700">
                <li>Works 100% Offline (Data stored in browser).</li>
                <li>AI Prescription Scanning & Diet Planning (Requires Internet + API Key).</li>
                <li>WhatsApp Integration for digital prescriptions and reminders.</li>
                <li>Track patient "Udhaar" (Outstanding Payments).</li>
              </ul>
            </div>
          </div>
        );

      case 'dashboard':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Dashboard Overview</h2>
            <p className="text-gray-600">The central hub for your practice metrics.</p>
            <ul className="space-y-3">
              <li className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                <strong className="block text-gray-800">Clinic Financials:</strong> Shows Total Revenue, Expenses, and <strong>Net Income</strong>.
              </li>
              <li className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                <strong className="block text-gray-800">Today's Activity:</strong> View daily collection, number of patient visits, and treatments/medicines billed.
              </li>
              <li className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                <strong className="block text-gray-800">Low Meds Alert:</strong> Automatically highlights medicines that are running low in your pharmacy.
              </li>
            </ul>
          </div>
        );

      case 'pos':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">New Visit / Billing</h2>
            <p className="text-gray-600">Process patient visits and generate invoices.</p>
            
            <h3 className="font-bold text-lg mt-4">How to record a visit:</h3>
            <ol className="list-decimal list-inside space-y-2 text-gray-700 bg-white p-4 rounded-xl border border-gray-100">
              <li><strong>Add Services/Meds:</strong> Select treatments or medicines from the grid or search bar.</li>
              <li><strong>Select Patient:</strong> Essential for maintaining medical history and tracking payments. Search by name or phone.</li>
              <li><strong>Discount:</strong> Apply a fixed amount (₹) or percentage (%) discount if applicable.</li>
              <li><strong>Checkout:</strong> Click "Checkout". A payment modal will appear.</li>
              <li><strong>Payment Status:</strong> 
                <ul className="list-disc list-inside ml-4 mt-1 text-sm text-gray-500">
                  <li>Enter full amount for paid visits.</li>
                  <li>Enter <strong>0</strong> or partial amount to record as pending balance (Udhaar).</li>
                </ul>
              </li>
              <li><strong>Invoice:</strong> After saving, click "Print Invoice" to generate a prescription/bill.</li>
            </ol>
          </div>
        );

      case 'inventory':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Pharmacy & Services</h2>
            <p className="text-gray-600">Manage your medicines, consumables, and service list.</p>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-xl border border-gray-200">
                <h4 className="font-bold mb-2">Adding Items</h4>
                <p className="text-sm text-gray-600">Click "Add". Enter <strong>Cost Price</strong> (purchase rate) and <strong>Selling Price</strong>. Use Categories like "Medicine", "Consultation", "Lab Test".</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200">
                <h4 className="font-bold mb-2">Stock Adjustment</h4>
                <p className="text-sm text-gray-600">Click the "Refresh" icon on any row to manually Add or Remove stock (e.g., for expired medicines).</p>
              </div>
            </div>
          </div>
        );

      case 'customers':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Patient CRM</h2>
            
            <div className="space-y-4">
              <div className="border-l-4 border-green-500 pl-4 bg-white p-3 rounded-r-xl shadow-sm">
                <h3 className="font-bold">Medical Profile</h3>
                <p className="text-sm text-gray-600">Store clinical notes, allergies, and medical history. You can now use <strong>Voice Dictation</strong> to record medical history.</p>
              </div>

              <div className="border-l-4 border-red-500 pl-4 bg-white p-3 rounded-r-xl shadow-sm">
                <h3 className="font-bold">Outstanding Payments</h3>
                <ul className="list-disc list-inside text-sm text-gray-600 mt-1">
                  <li><strong>Tracking:</strong> Any unpaid amount automatically appears in the patient's record.</li>
                  <li><strong>Reminders:</strong> Click "Remind" to generate a polite WhatsApp payment reminder.</li>
                </ul>
              </div>
            </div>
          </div>
        );

      case 'marketing':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Patient Engagement</h2>
            <p className="text-gray-600">Retain patients with automated tools.</p>

            <ul className="space-y-3">
              <li className="bg-white p-4 rounded-xl shadow-sm">
                <strong className="text-orange-600 flex items-center gap-2"><Users size={16}/> Win-Back Campaigns</strong>
                <p className="text-sm mt-1">Automatically detects patients who haven't visited in 30+ days. Click "Generate" to create a "Time for your check-up" message.</p>
              </li>
              <li className="bg-white p-4 rounded-xl shadow-sm">
                <strong className="text-blue-600 flex items-center gap-2"><MessageSquareQuote size={16}/> Offer Maker</strong>
                <p className="text-sm mt-1">Create personalized care messages or health tips based on the patient's history (e.g. Dental Hygiene tips for dental patients).</p>
              </li>
            </ul>
          </div>
        );

      case 'tasks':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Staff Task Manager</h2>
            <p className="text-gray-600">Assign duties to nurses or receptionists.</p>
            <div className="bg-white p-4 rounded-xl border border-gray-200">
                <p className="text-sm">
                    Create tasks like "Sterilize Instruments", "Call pending appointments", or "Restock Cotton".
                </p>
            </div>
          </div>
        );

      case 'finance':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Expenses & Suppliers</h2>
            
            <div className="space-y-3">
                <div className="p-4 bg-red-50 rounded-xl border border-red-100">
                    <h3 className="font-bold text-red-800">Expense Tracker</h3>
                    <p className="text-sm text-red-700">Record clinic costs like Rent, Electricity, Staff Salary, or Lab Fees.</p>
                </div>
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                    <h3 className="font-bold text-blue-800">Supplier Management</h3>
                    <p className="text-sm text-blue-700">Manage contacts for pharmaceutical distributors and lab partners.</p>
                </div>
            </div>
          </div>
        );

      case 'ai':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">AI Assistant Features</h2>
            <p className="text-gray-600">Powered by Google Gemini.</p>
            
            <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 mb-4">
                <strong className="text-purple-800 block mb-1">⚠️ Requirement</strong>
                <p className="text-sm text-purple-700">You must enter a valid Google Gemini API Key in <strong>Settings</strong>.</p>
            </div>

            <ul className="space-y-3">
                <li className="bg-white p-3 rounded-lg shadow-sm">
                    <strong>Scan Medical Record:</strong> Upload a photo of a previous prescription or bill. AI will digitize it.
                </li>
                <li className="bg-white p-3 rounded-lg shadow-sm">
                    <strong>Diet Planner:</strong> Generate personalized diet plans based on patient BMI and preferences.
                </li>
                <li className="bg-white p-3 rounded-lg shadow-sm">
                    <strong>Review Manager:</strong> AI writes professional replies to Google Reviews.
                </li>
            </ul>
          </div>
        );

      case 'settings':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Settings & Data Safety</h2>
            
            <div className="space-y-4">
                <div className="bg-white p-4 rounded-xl shadow-sm">
                    <h3 className="font-bold mb-2">Clinic Configuration</h3>
                    <p className="text-sm text-gray-600">Set Clinic Name, Specialization (Dental/Physio/General), Logo, and Footer text for prescriptions.</p>
                </div>

                <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-green-500">
                    <h3 className="font-bold mb-2">Backup & Restore</h3>
                    <p className="text-sm text-gray-600 mb-2">Your patient data is private and stored in your browser.</p>
                    <ul className="list-disc list-inside text-sm text-gray-600">
                        <li><strong>Backup:</strong> Download a JSON file with ALL patient records regularly.</li>
                        <li><strong>Restore:</strong> Use this file to move data to another computer.</li>
                    </ul>
                </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-full gap-6">
      {/* Sidebar (Desktop) */}
      <div className="hidden md:block w-64 bg-white rounded-2xl shadow-sm border border-gray-200 h-full overflow-y-auto">
        <div className="p-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-800 flex items-center gap-2">
                <BookOpen className="text-blue-600" size={20} /> User Guide
            </h2>
        </div>
        <div className="p-2 space-y-1">
            {sections.map(section => (
                <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl text-sm font-medium transition-colors ${
                        activeSection === section.id 
                        ? 'bg-blue-50 text-blue-700' 
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <section.icon size={18} />
                        {section.title}
                    </div>
                    {activeSection === section.id && <ChevronRight size={16} />}
                </button>
            ))}
        </div>
      </div>

      {/* Mobile Dropdown Nav */}
      <div className="md:hidden bg-white p-4 rounded-xl border border-gray-200 mb-4 sticky top-0 z-10 shadow-sm">
          <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Jump to Topic</label>
          <div className="relative">
              <select 
                value={activeSection}
                onChange={(e) => setActiveSection(e.target.value)}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none appearance-none font-medium"
              >
                  {sections.map(s => (
                      <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
          </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8 overflow-y-auto h-full">
          {renderContent()}
      </div>
    </div>
  );
};
