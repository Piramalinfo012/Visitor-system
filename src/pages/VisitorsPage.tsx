import React, { useState, useMemo } from 'react';
import { Users, Clock, Search, Filter, Plus, X, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import VisitorTable from '../components/VisitorTable';
import VisitorForm from '../components/VisitorForm';
import { Visitor, VisitorFormData } from '../types';

interface VisitorsPageProps {
  visitors: Visitor[];
  onExit: (id: string) => void;
  onEdit: (rowIndex: number, data: Partial<VisitorFormData>) => Promise<void>;
  onDelete?: (rowIndex: number) => Promise<void>;
  isLoading: boolean;
  onNewEntry: (data: VisitorFormData) => Promise<void>;
  isSubmitting: boolean;
}

export default function VisitorsPage({ visitors, onExit, onEdit, onDelete, isLoading, onNewEntry, isSubmitting }: VisitorsPageProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');

  const getDateKey = (value: string | Date) => {
    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const activeVisitors = useMemo(() => visitors.filter(v => 
    v.status === 'IN' && (!selectedDate || getDateKey(v.timestamp) === selectedDate)
  ), [visitors, selectedDate]);

  const handleFormSubmit = async (data: VisitorFormData) => {
    await onNewEntry(data);
    setIsFormOpen(false);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 md:space-y-3">
      <div className="flex min-w-0 flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-[clamp(1.35rem,6vw,1.7rem)] md:text-xl font-black md:font-bold text-slate-900 flex items-center gap-2 tracking-tight leading-tight">
            <Users className="w-7 h-7 text-winter-slate" />
            Active Visitors
          </h1>
          <p className="text-slate-500 text-sm leading-tight">Manage visitors currently inside the premises</p>
        </div>
        
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:flex md:items-center gap-3 md:gap-4">
          <div className="min-w-0 overflow-hidden rounded-2xl border border-winter-light/40 bg-gradient-to-br from-winter-light/30 via-white to-white px-4 py-2.5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-winter-slate text-white shadow-md shadow-winter-slate/20">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0 leading-tight">
                <p className="text-xl font-black text-winter-dark">{activeVisitors.length}</p>
                <p className="text-[11px] font-black uppercase tracking-wide text-winter-slate">Active Now</p>
              </div>
            </div>
          </div>
          
          <button 
            onClick={() => setIsFormOpen(true)}
            className="w-full min-w-0 flex items-center justify-center gap-2 bg-winter-slate text-white px-4 md:px-6 py-2.5 rounded-xl font-bold hover:bg-winter-dark transition-all shadow-lg shadow-winter-slate/20"
          >
            <Plus className="w-5 h-5" />
            New Entry
          </button>
        </div>
      </div>

      <div className="w-full max-w-full bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-4 py-3 md:py-2 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
            <Filter className="w-4 h-4" />
            Showing: Status "IN"{selectedDate ? ` & Date "${selectedDate}"` : ""}
          </div>
          <label className="flex w-full md:w-auto items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-600 shadow-sm">
            <Calendar className="w-4 h-4 text-winter-slate" />
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="w-full md:w-40 bg-transparent text-sm font-semibold text-slate-700 outline-none"
            />
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate("")}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="Clear date"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </label>
        </div>
        
        <VisitorTable 
          visitors={activeVisitors} 
          onExit={onExit} 
          onEdit={onEdit}
          onDelete={onDelete}
          isLoading={isLoading} 
        />
      </div>

      {/* New Entry Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 overflow-x-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-4xl max-h-[92vh] md:max-h-[90vh] overflow-y-auto overflow-x-hidden rounded-t-3xl md:rounded-none"
            >
              <div className="absolute top-4 right-4 z-10">
                <button 
                  onClick={() => setIsFormOpen(false)}
                  className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <VisitorForm onSubmit={handleFormSubmit} isLoading={isSubmitting} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
