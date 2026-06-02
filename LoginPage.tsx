/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, Key, Eye, EyeOff, Mail, AlertCircle } from 'lucide-react';
import { UserSession } from './types';
import { saveSession, getUsers } from '../db';

interface LoginPageProps {
  onLoginSuccess: (session: UserSession) => void;
  addToast: (msg: string, type: 'success' | 'error') => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, addToast }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Schema Validation
    if (!email || !password) {
      setError('Please fill in all fields.');
      addToast('Missing email or password', 'error');
      return;
    }

    const registeredUsers = getUsers();
    const matchedUser = registeredUsers.find(
      u => u.email.toLowerCase().trim() === email.toLowerCase().trim() && u.password === password
    );

    if (matchedUser) {
      if (matchedUser.role === 'Data Collector') {
        setError('Access Blocked: Data Collectors do not have administrative system login accounts.');
        addToast('Data Collectors do not have accounts', 'error');
        return;
      }

      const session: UserSession = {
        isLoggedIn: true,
        username: matchedUser.username,
        role: matchedUser.role,
        email: matchedUser.email,
      };
      
      saveSession(session, 30); // 30 minutes session timeout default
      onLoginSuccess(session);
      addToast(`Logged in successfully as ${matchedUser.role}`, 'success');
    } else {
      setError('Invalid credentials. Please make sure the email and password are correct.');
      addToast('Invalid login credentials', 'error');
    }
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12 relative font-sans">
      <div id="login-card" className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 p-8 shadow-2xl relative z-10">
        <div className="flex flex-col items-center text-center mb-8">
          {/* Raising the Village Brand Logo */}
          <div className="text-[#0B3C33] flex items-center justify-center mb-5 select-none hover:scale-105 transition-all">
            <svg viewBox="0 0 450 120" className="h-14 w-auto" fill="currentColor">
              {/* Emblem dots and vertical lines of Raising the Village logo */}
              <g fill="currentColor">
                <circle cx="45" cy="15" r="3.5" />
                <circle cx="35" cy="27" r="3.5" />
                <circle cx="45" cy="27" r="3.5" />
                <circle cx="55" cy="27" r="3.5" />
                <circle cx="25" cy="39" r="3.5" />
                <circle cx="35" cy="39" r="3.5" />
                <circle cx="45" cy="39" r="3.5" />
                <circle cx="55" cy="39" r="3.5" />
                <circle cx="65" cy="39" r="3.5" />
                <circle cx="15" cy="51" r="3.5" />
                <circle cx="75" cy="51" r="3.5" />
                
                <line x1="25" y1="58" x2="25" y2="92" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="35" y1="58" x2="35" y2="98" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="45" y1="51" x2="45" y2="104" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="55" y1="58" x2="55" y2="98" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="65" y1="58" x2="65" y2="92" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
              </g>
              <text x="95" y="52" fontFamily="system-ui, sans-serif" fontSize="33" fontWeight="900" letterSpacing="0.05em">RAISING</text>
              <text x="95" y="88" fontFamily="system-ui, sans-serif" fontSize="31" fontWeight="800" letterSpacing="0.04em">THE VILLAGE</text>
            </svg>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">RTV Hardware Hub</h1>
          <p className="text-slate-500 text-sm mt-1">Authorized Administrative Access Portal</p>
        </div>

        {error && (
          <div id="login-error-alert" className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-700 text-xs font-semibold">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-slate-600 text-xs font-bold uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                id="email"
                type="email"
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-11 pr-4 text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all font-sans font-medium"
                placeholder="admin@rtv.gov.ug"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-slate-600 text-xs font-bold uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-11 pr-11 text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all font-sans font-medium"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                id="toggle-password"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            id="btn-login-submit"
            className="w-full bg-[#0B3C33] hover:bg-[#124B40] text-emerald-100 hover:text-white font-bold py-3.5 px-4 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-150 cursor-pointer text-sm tracking-wide mt-2 active:scale-98"
          >
            Authenticate Credentials
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
          <p className="text-slate-400 text-xs leading-relaxed">
            Security Notice: All login sessions and database alterations are fully logged and subject to audit. Data Collectors do not have dashboard accounts.
          </p>
        </div>
      </div>
    </div>
  );
};
