import React, { useState } from 'react';
import { User, Lock, LayoutDashboard, RefreshCcw } from 'lucide-react';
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
    <div className="min-h-screen bg-winter-dark flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
      >
        <div className="bg-winter-dark p-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-winter-slate rounded-2xl shadow-lg shadow-winter-slate/20 mb-4">
            <LayoutDashboard className="text-white w-8 h-8" />
          </div>
          <h1 className="text-white text-2xl font-bold tracking-tight">Visitor FMS</h1>
          <p className="text-white/60 text-sm mt-1">Piramal Petroleum Pvt. Ltd</p>
        </div>

        <div className="p-8">
          <div className="mb-8 text-center">
            <h2 className="text-xl font-bold text-slate-900">Security Login</h2>
            <p className="text-slate-500 text-sm">Enter your credentials to access the gate system</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <User className="w-4 h-4" /> User ID
              </label>
              <input
                required
                type="text"
                placeholder="Enter your User ID"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate focus:border-transparent outline-none transition-all"
                value={userId}
                onChange={e => setUserId(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Lock className="w-4 h-4" /> Password
              </label>
              <input
                required
                type="password"
                placeholder="Enter your password"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate focus:border-transparent outline-none transition-all"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>

            <button
              disabled={isLoading}
              type="submit"
              className="w-full py-4 bg-winter-slate hover:bg-winter-dark text-white rounded-xl font-bold shadow-lg shadow-winter-slate/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <RefreshCcw className="w-5 h-5 animate-spin" />
                  Authenticating...
                </>
              ) : (
                'Login to Dashboard'
              )}
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-400">
              Authorized Personnel Only. All access is logged.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
