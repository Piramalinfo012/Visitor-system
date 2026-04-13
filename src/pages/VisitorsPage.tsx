import React, { useState, useMemo } from 'react';
import { Users, Clock, Search, Filter, Plus, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import VisitorTable from '../components/VisitorTable';
import VisitorForm from '../components/VisitorForm';
import { Visitor, VisitorFormData } from '../types';

interface VisitorsPageProps {
  visitors: Visitor[];
  onExit: (id: string) => void;
  onEdit: (rowIndex: number, data: Partial<VisitorFormData>) => Promise<void>;
  onDelete: (rowIndex: number) => Promise<void>;
  isLoading: boolean;
  onNewEntry: (data: VisitorFormData) => Promise<void>;
  isSubmitting: boolean;
}

export default function VisitorsPage({ visitors, onExit, onEdit, onDelete, isLoading, onNewEntry, isSubmitting }: VisitorsPageProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Filter for Today's entries that are still "IN"
  const activeVisitors = useMemo(() => {
    const today = new Date().toLocaleDateString();
    return visitors.filter(v => {
      const vDate = new Date(v.timestamp).toLocaleDateString();
      return vDate === today && v.status === 'IN';
    });
  }, [visitors]);

  const handleFormSubmit = async (data: VisitorFormData) => {
    await onNewEntry(data);
    setIsFormOpen(false);
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-8 h-8 text-winter-slate" />
            Active Visitors (Today)
          </h1>
          <p className="text-slate-500 text-sm">Manage visitors currently inside the premises</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-winter-light/20 px-4 py-2 rounded-xl border border-winter-light/30">
            <Clock className="w-5 h-5 text-winter-slate" />
            <span className="text-sm font-bold text-winter-dark">{activeVisitors.length} Active Now</span>
          </div>
          
          <button 
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 bg-winter-slate text-white px-6 py-2.5 rounded-xl font-bold hover:bg-winter-dark transition-all shadow-lg shadow-winter-slate/20"
          >
            <Plus className="w-5 h-5" />
            New Entry
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
            <Filter className="w-4 h-4" />
            Showing: Status "IN" & Date "Today"
          </div>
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
              className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto"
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
