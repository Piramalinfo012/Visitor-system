import React, { useState } from 'react';
import { User, Lock, LayoutDashboard, RefreshCcw, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { visitorService } from '../services/api';
import { User as UserType } from '../types';
import { toast } from 'react-hot-toast';

interface LoginProps {
  onLogin: (user: UserType) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !password) {
      toast.error('Please enter both User ID and Password');
      return;
    }

    try {
      setIsLoading(true);
      const user = await visitorService.login(userId, password);
      if (user) {
        toast.success(`Welcome back, ${user.username}!`);
        onLogin(user);
      } else {
        toast.error('Invalid User ID or Password');
      }
    } catch (error) {
      toast.error('Connection error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-winter-dark flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-winter-slate/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-winter-light/10 rounded-full blur-[120px]" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl overflow-hidden relative z-10 border border-white/20"
      >
        <div className="bg-winter-dark p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center justify-center w-20 h-20 bg-winter-slate rounded-3xl shadow-xl shadow-winter-slate/40 mb-6 relative z-10"
          >
            <ShieldCheck className="text-white w-10 h-10" />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-white text-3xl font-black tracking-tight mb-2"
          >
            VISITOR FMS
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-winter-light/60 text-sm font-medium uppercase tracking-[0.2em]"
          >
            Piramal Petroleum Pvt. Ltd
          </motion.p>
        </div>

        <div className="p-10">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Security Login</h2>
            <p className="text-slate-500 text-sm">Access the industrial gate management system</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                User ID
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-winter-slate transition-colors">
                  <User className="w-5 h-5" />
                </div>
                <input
                  required
                  type="text"
                  placeholder="Enter your User ID"
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-winter-slate focus:border-transparent outline-none transition-all font-medium text-slate-700 placeholder:text-slate-300"
                  value={userId}
                  onChange={e => setUserId(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                Password
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-winter-slate transition-colors">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-winter-slate focus:border-transparent outline-none transition-all font-medium text-slate-700 placeholder:text-slate-300"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-winter-slate transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              disabled={isLoading}
              type="submit"
              className="w-full py-4.5 bg-winter-slate hover:bg-winter-dark text-white rounded-2xl font-black text-lg shadow-xl shadow-winter-slate/30 transition-all active:scale-[0.98] flex items-center justify-center gap-3 mt-4"
            >
              {isLoading ? (
                <>
                  <RefreshCcw className="w-6 h-6 animate-spin" />
                  AUTHENTICATING...
                </>
              ) : (
                <>
                  LOGIN TO SYSTEM
                </>
              )}
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-slate-100 text-center">
            <div className="inline-flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              <ShieldCheck className="w-3 h-3" />
              Secure Industrial Access
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* Footer Info */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/20 text-[10px] font-bold uppercase tracking-[0.3em] whitespace-nowrap">
        Authorized Personnel Only • Piramal Petroleum Pvt. Ltd
      </div>
    </div>
  );
}
