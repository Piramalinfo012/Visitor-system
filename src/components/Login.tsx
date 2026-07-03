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
    <div className="h-[100dvh] min-h-screen bg-winter-dark flex flex-col items-center justify-center gap-2 px-3 py-3 relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-winter-slate/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-winter-light/10 rounded-full blur-[120px]" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-[20rem] sm:max-w-sm bg-white rounded-[1.25rem] shadow-2xl overflow-hidden relative z-10 border border-white/20"
      >
        <div className="bg-winter-dark px-5 py-3 sm:px-6 sm:py-4 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 bg-winter-slate rounded-xl shadow-xl shadow-winter-slate/40 mb-2 sm:mb-3 relative z-10"
          >
            <ShieldCheck className="text-white w-6 h-6" />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-white text-lg sm:text-xl font-black tracking-tight mb-1"
          >
            VISITOR FMS
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-winter-light/60 text-[10px] font-medium uppercase tracking-[0.14em]"
          >
            Piramal Petroleum Pvt. Ltd
          </motion.p>
        </div>

        <div className="px-5 py-4 sm:px-6 sm:py-5">
          <div className="mb-3 sm:mb-4 text-center">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Security Login</h2>
            <p className="text-slate-500 text-xs leading-tight">Access the industrial gate management system</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5 sm:space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                User ID
              </label>
              <div className="relative group">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-winter-slate transition-colors">
                  <User className="w-5 h-5" />
                </div>
                <input
                  required
                  type="text"
                  placeholder="Enter your User ID"
                  className="w-full pl-10 pr-4 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate focus:border-transparent outline-none transition-all font-medium text-slate-700 placeholder:text-slate-300"
                  value={userId}
                  onChange={e => setUserId(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                Password
              </label>
              <div className="relative group">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-winter-slate transition-colors">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate focus:border-transparent outline-none transition-all font-medium text-slate-700 placeholder:text-slate-300"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-winter-slate transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              disabled={isLoading}
              type="submit"
              className="w-full py-2.5 sm:py-3 bg-winter-slate hover:bg-winter-dark text-white rounded-xl font-black text-sm shadow-xl shadow-winter-slate/30 transition-all active:scale-[0.98] flex items-center justify-center gap-3 mt-2"
            >
              {isLoading ? (
                <>
                  <RefreshCcw className="w-5 h-5 animate-spin" />
                  AUTHENTICATING...
                </>
              ) : (
                <>
                  LOGIN TO SYSTEM
                </>
              )}
            </button>
          </form>

          <div className="mt-3 pt-3 sm:mt-4 sm:pt-4 border-t border-slate-100 text-center">
            <div className="inline-flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              <ShieldCheck className="w-3 h-3" />
              Secure Industrial Access
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* Footer Info */}
      <div className="relative z-10 px-3 text-center text-white/40 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] sm:tracking-[0.18em] leading-tight">
        DEVELOPED BY DEEPAK SAHU
      </div>
    </div>
  );
}
