
import React, { useState, useEffect } from 'react';
import { User, UserRole, TimeLog, ViewState } from '../types';
import * as StorageService from '../services/storageService';
import { Users, Clock, Plus, Trash2, Shield, UserPlus, X, CheckSquare, Square, Stethoscope, ShoppingCart, UserCog } from 'lucide-react';

export const StaffManager: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<TimeLog[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null); 
  
  // Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.RECEPTIONIST);
  
  // Granular permissions state
  const [selectedPermissions, setSelectedPermissions] = useState<Set<ViewState>>(new Set());

  useEffect(() => {
    refreshData();
    const stored = localStorage.getItem('smart_retail_current_user');
    if (stored) setCurrentUser(JSON.parse(stored));
  }, []);

  const refreshData = async () => {
    setUsers(StorageService.getUsers());
    const timeLogs = await StorageService.getTimeLogs();
    setLogs(timeLogs.reverse()); // Newest first
  };

  const handleRoleChange = (newRole: UserRole) => {
      setRole(newRole);
      // Clinical Role Templates
      let defaultPerms: ViewState[] = [];
      if (newRole === UserRole.SUPER_ADMIN) {
          defaultPerms = Object.values(ViewState);
      } else if (newRole === UserRole.MANAGER) {
          defaultPerms = Object.values(ViewState).filter(v => v !== ViewState.SUPER_ADMIN);
      } else if (newRole === UserRole.DOCTOR) {
          defaultPerms = [
              ViewState.DASHBOARD, 
              ViewState.CUSTOMERS, 
              ViewState.CONSULTATION, 
              ViewState.SCAN_BILL, 
              ViewState.OFFER_MAKER, 
              ViewState.TASKS, 
              ViewState.GUIDE
          ];
      } else if (newRole === UserRole.PHARMACIST) {
          defaultPerms = [
              ViewState.DASHBOARD, 
              ViewState.POS, 
              ViewState.INVENTORY, 
              ViewState.SUPPLIERS, 
              ViewState.REPORTS, 
              ViewState.TASKS, 
              ViewState.GUIDE
          ];
      } else if (newRole === UserRole.RECEPTIONIST) {
          defaultPerms = [
              ViewState.DASHBOARD, 
              ViewState.CUSTOMERS, 
              ViewState.POS, 
              ViewState.EXPENSES, 
              ViewState.TASKS, 
              ViewState.GUIDE
          ];
      }
      setSelectedPermissions(new Set(defaultPerms));
  };

  const togglePermission = (view: ViewState) => {
      const newSet = new Set(selectedPermissions);
      if (newSet.has(view)) newSet.delete(view);
      else newSet.add(view);
      setSelectedPermissions(newSet);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
        const newUser: User = {
            id: crypto.randomUUID(),
            username: username.toLowerCase().trim(),
            password,
            name,
            role,
            permissions: Array.from(selectedPermissions)
        };
        await StorageService.addUser(newUser);
        setIsModalOpen(false);
        // Reset form
        setUsername('');
        setPassword('');
        setName('');
        setRole(UserRole.RECEPTIONIST);
        setSelectedPermissions(new Set());
        refreshData();
    } catch (err: any) {
        alert(err.message);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (currentUser && currentUser.id === id) {
        alert("You cannot delete your own account while logged in.");
        return;
    }
    if (confirm('Delete this user? Access will be revoked immediately.')) {
        await StorageService.deleteUser(id);
        refreshData();
    }
  };

  const getDuration = (start: string, end?: string) => {
      if (!end) return 'Active Now';
      const diff = new Date(end).getTime() - new Date(start).getTime();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      return `${hours}h ${minutes}m`;
  };

  const viewLabels: Record<string, { label: string, group: string }> = {
      [ViewState.DASHBOARD]: { label: 'Analytics Dashboard', group: 'Clinical' },
      [ViewState.CONSULTATION]: { label: 'Doctor Room', group: 'Clinical' },
      [ViewState.CUSTOMERS]: { label: 'Patient Database', group: 'Clinical' },
      [ViewState.SCAN_BILL]: { label: 'AI Document Digitizer', group: 'Clinical' },
      [ViewState.OFFER_MAKER]: { label: 'CRM Tips & Offers', group: 'Growth' },
      [ViewState.MARKETING]: { label: 'Campaign Hub', group: 'Growth' },
      [ViewState.REVIEW_MANAGER]: { label: 'Review Assistant', group: 'Growth' },
      [ViewState.POS]: { label: 'Pharmacy Billing', group: 'Inventory' },
      [ViewState.INVENTORY]: { label: 'Drug Stock Control', group: 'Inventory' },
      [ViewState.SUPPLIERS]: { label: 'Drug Vendors', group: 'Inventory' },
      [ViewState.EXPENSES]: { label: 'Clinic Expenses', group: 'Admin' },
      [ViewState.REPORTS]: { label: 'Financial Reports', group: 'Admin' },
      [ViewState.STAFF]: { label: 'Staff Management', group: 'Admin' },
      [ViewState.SETTINGS]: { label: 'System Settings', group: 'Admin' },
      [ViewState.TASKS]: { label: 'Daily Tasks', group: 'Admin' },
      [ViewState.GUIDE]: { label: 'Manual/Guide', group: 'Misc' },
      [ViewState.SUPER_ADMIN]: { label: 'License Console', group: 'System' }
  };

  return (
    <div className="space-y-6 pb-20 no-scrollbar">
      <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Staff Management</h2>
            <p className="text-sm text-slate-500 font-medium uppercase tracking-wider">Control clinic access & roles</p>
        </div>
        <button 
            onClick={() => {
                handleRoleChange(UserRole.RECEPTIONIST);
                setIsModalOpen(true);
            }}
            className="bg-slate-900 text-white px-6 py-3 rounded-2xl flex items-center gap-2 hover:bg-black transition-all shadow-xl shadow-slate-200 font-black text-xs uppercase tracking-widest"
        >
            <UserPlus size={16} /> New Member
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col h-[500px]">
              <h3 className="font-black text-[10px] text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2"><Users size={16}/> Professional Roster</h3>
              <div className="flex-1 overflow-y-auto no-scrollbar pr-2 space-y-3">
                  {users.map(u => (
                      <div key={u.id} className="flex flex-col p-4 bg-slate-50 rounded-[1.5rem] border border-slate-100 gap-2 transition-all hover:bg-white hover:shadow-md group">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-white shadow-lg ${
                                    u.role === UserRole.SUPER_ADMIN ? 'bg-purple-600' :
                                    u.role === UserRole.MANAGER ? 'bg-indigo-600' :
                                    u.role === UserRole.DOCTOR ? 'bg-teal-600' :
                                    u.role === UserRole.PHARMACIST ? 'bg-blue-600' : 'bg-slate-400'
                                }`}>
                                    {u.role === UserRole.DOCTOR ? <Stethoscope size={20}/> : 
                                     u.role === UserRole.PHARMACIST ? <ShoppingCart size={20}/> : 
                                     u.name.charAt(0)}
                                </div>
                                <div>
                                    <p className="font-black text-slate-800 text-sm">{u.name} {currentUser?.id === u.id && '(Me)'}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="bg-white px-2 py-0.5 rounded-lg text-[9px] font-black uppercase text-slate-500 border border-slate-200 tracking-tighter">{u.role}</span>
                                        <span className="text-[9px] font-bold text-slate-400">@{u.username}</span>
                                    </div>
                                </div>
                            </div>
                            {u.role !== UserRole.SUPER_ADMIN && currentUser?.id !== u.id && (
                                <button onClick={() => handleDeleteUser(u.id)} className="text-slate-300 hover:text-red-500 p-2 transition-colors opacity-0 group-hover:opacity-100">
                                    <Trash2 size={18} />
                                </button>
                            )}
                          </div>
                          <div className="text-[9px] font-black text-slate-400 border-t border-slate-200/50 pt-2 mt-1 uppercase tracking-widest flex justify-between">
                              <span>Privileges: {u.permissions ? u.permissions.length : 'ALL'} MODULES</span>
                              {u.role === UserRole.SUPER_ADMIN && <Shield size={10} className="text-purple-400"/>}
                          </div>
                      </div>
                  ))}
              </div>
          </div>

          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 h-[500px] flex flex-col">
              <h3 className="font-black text-[10px] text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2"><Clock size={16}/> Professional Logs</h3>
              <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
                  {logs.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full opacity-20"><Clock size={48} className="mb-2"/><p className="text-[10px] font-black uppercase">No shifts logged</p></div>
                  ) : (
                      logs.map(log => (
                          <div key={log.id} className="text-[11px] p-4 bg-slate-50 rounded-2xl border-b border-slate-100 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                  <div className={`w-2 h-2 rounded-full ${log.checkOut ? 'bg-slate-300' : 'bg-green-500 animate-pulse'}`}></div>
                                  <div>
                                    <p className="font-black text-slate-800 uppercase tracking-tighter">{log.userName}</p>
                                    <p className="text-[9px] text-slate-400 font-bold">{new Date(log.checkIn).toLocaleString()}</p>
                                  </div>
                              </div>
                              <div className="text-right">
                                  <p className="font-black text-slate-500 uppercase tracking-tighter">{log.checkOut ? 'COMPLETED' : 'ON DUTY'}</p>
                                  <p className="text-[9px] text-slate-400 font-bold">{getDuration(log.checkIn, log.checkOut)}</p>
                              </div>
                          </div>
                      ))
                  )}
              </div>
          </div>
      </div>

      {isModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
              <div className="bg-white rounded-[3rem] w-full max-w-2xl p-8 relative max-h-[90vh] overflow-y-auto no-scrollbar animate-in zoom-in duration-300 shadow-2xl">
                  <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition-colors"><X size={28} /></button>
                  <div className="mb-8">
                    <h3 className="text-2xl font-black text-slate-800">Add Clinic Member</h3>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Assign roles and strict access</p>
                  </div>
                  
                  <form onSubmit={handleAddUser} className="space-y-8">
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Full Identity</label>
                            <input required value={name} onChange={e => setName(e.target.value)} className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm" placeholder="e.g. Dr. Sarah Connor" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Member Role</label>
                            <select value={role} onChange={e => handleRoleChange(e.target.value as UserRole)} className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm appearance-none cursor-pointer">
                                <option value={UserRole.RECEPTIONIST}>Receptionist</option>
                                <option value={UserRole.DOCTOR}>Doctor / Consultant</option>
                                <option value={UserRole.PHARMACIST}>Pharmacist</option>
                                <option value={UserRole.MANAGER}>Clinic Manager</option>
                                <option value={UserRole.SUPER_ADMIN}>Super Admin</option>
                            </select>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Username (Login ID)</label>
                            <input required value={username} onChange={e => setUsername(e.target.value)} className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm" placeholder="sarah.c" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Private Pin/Password</label>
                            <input required type="text" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-4 bg-slate-50 border-0 rounded-2xl outline-none focus:ring-4 focus:ring-teal-50 font-bold text-sm" placeholder="••••" />
                        </div>
                      </div>
                      
                      <div className="bg-slate-50 rounded-[2rem] p-6 border border-slate-100">
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Module Access Control</label>
                          <div className="grid grid-cols-2 gap-3">
                              {Object.values(ViewState).filter(v => v !== ViewState.SUPER_ADMIN).map(view => {
                                  const isChecked = selectedPermissions.has(view);
                                  return (
                                  <div key={view} 
                                       onClick={() => togglePermission(view)}
                                       className={`flex items-center gap-3 cursor-pointer p-3 rounded-xl transition-all border ${isChecked ? 'bg-white border-teal-200 shadow-sm' : 'border-transparent opacity-50 hover:opacity-100'}`}
                                  >
                                      <div className={`transition-colors ${isChecked ? 'text-teal-600' : 'text-slate-300'}`}>
                                          {isChecked ? <CheckSquare size={18} strokeWidth={3} /> : <Square size={18} />}
                                      </div>
                                      <div>
                                          <p className={`text-[10px] font-black uppercase tracking-tight ${isChecked ? 'text-slate-900' : 'text-slate-400'}`}>
                                              {viewLabels[view]?.label || view}
                                          </p>
                                          <p className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter leading-none">{viewLabels[view]?.group}</p>
                                      </div>
                                  </div>
                              )})}
                          </div>
                      </div>

                      <button type="submit" className="w-full bg-slate-900 text-white py-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all active:scale-[0.98]">Authorize Access</button>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
