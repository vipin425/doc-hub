
import React, { useState } from 'react';
import { User, UserRole, AppSettings } from '../types';
import * as StorageService from '../services/storageService';
import { Lock, User as UserIcon, LogIn, Store } from 'lucide-react';

interface Props {
  onLogin: (user: User) => void;
  settings: AppSettings;
}

export const Login: React.FC<Props> = ({ onLogin, settings }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const users = StorageService.getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        onLogin(user);
    } else {
        setError('Invalid username or password');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-8 md:p-10 border border-slate-100">
        <div className="flex flex-col items-center mb-10">
            <div className="w-20 h-20 bg-teal-600 rounded-[2rem] flex items-center justify-center text-white mb-6 shadow-xl shadow-teal-100">
                <Store size={40} />
            </div>
            <h1 className="text-3xl font-black text-slate-800 text-center leading-tight tracking-tight">{settings.shopName}</h1>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-2">Clinic Management OS</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Account ID</label>
                <div className="relative">
                    <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                    <input 
                        type="text" 
                        id="username-input"
                        value={username} 
                        onChange={e => setUsername(e.target.value)}
                        className="w-full pl-12 pr-4 py-4 border border-slate-100 bg-slate-50 rounded-2xl focus:ring-4 focus:ring-teal-50 focus:border-teal-500 outline-none transition-all text-sm font-bold"
                        placeholder="Username"
                    />
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Access PIN</label>
                <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                    <input 
                        type="password" 
                        value={password} 
                        onChange={e => setPassword(e.target.value)}
                        className="w-full pl-12 pr-4 py-4 border border-slate-100 bg-slate-50 rounded-2xl focus:ring-4 focus:ring-teal-50 focus:border-teal-500 outline-none transition-all text-sm font-bold"
                        placeholder="••••"
                    />
                </div>
            </div>

            {error && <div className="text-red-500 text-[10px] font-bold text-center uppercase tracking-wider bg-red-50 py-2 rounded-lg">{error}</div>}

            <button 
                type="submit"
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-black transition-all shadow-xl active:scale-[0.98] text-xs"
            >
                Authorize & Login
            </button>
        </form>
      </div>
    </div>
  );
};
