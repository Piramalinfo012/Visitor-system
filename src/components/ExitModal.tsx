import React, { useState } from 'react';
import { LogOut, X, MessageSquare, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface ExitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (remark: string, visitStatus: 'Completed' | 'Pending' | 'Revisit') => Promise<void>;
  isLoading: boolean;
}

export default function ExitModal({ isOpen, onClose, onSubmit, isLoading }: ExitModalProps) {
  const [remark, setRemark] = useState('');
  const [visitStatus, setVisitStatus] = useState<'Completed' | 'Pending' | 'Revisit'>('Completed');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remark.trim()) return;
    await onSubmit(remark, visitStatus);
    setRemark('');
    setVisitStatus('Completed');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="bg-winter-dark px-6 py-4 flex items-center justify-between">
              <h3 className="text-white font-bold flex items-center gap-2">
                <LogOut className="w-5 h-5" />
                Visitor Exit Confirmation
              </h3>
              <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl text-amber-800 text-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>Please provide a final remark before marking the visitor as exited. This action cannot be undone.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" /> Visit Status
                </label>
                <select
                  required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate focus:border-transparent outline-none transition-all"
                  value={visitStatus}
                  onChange={e => setVisitStatus(e.target.value as any)}
                >
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Revisit">Revisit</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" /> Exit Remark
                </label>
                <textarea
                  required
                  autoFocus
                  rows={3}
                  placeholder="e.g., Meeting finished, Goods delivered, etc."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate focus:border-transparent outline-none transition-all resize-none"
                  value={remark}
                  onChange={e => setRemark(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 px-4 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  disabled={isLoading || !remark.trim()}
                  type="submit"
                  className={cn(
                    "flex-1 py-3 px-4 rounded-xl font-bold text-white transition-all shadow-lg flex items-center justify-center gap-2",
                    isLoading || !remark.trim()
                      ? "bg-slate-300 cursor-not-allowed"
                      : "bg-winter-slate hover:bg-winter-dark active:scale-95"
                  )}
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <LogOut className="w-4 h-4" />
                      Confirm Exit
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
