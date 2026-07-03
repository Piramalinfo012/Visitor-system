import React, { useState, useMemo, useRef } from 'react';
import { History as HistoryIcon, Search, Calendar, Image as ImageIcon, Clock, User, Building2, Printer, Download, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Visitor } from '../types';
import { cn } from '../lib/utils';
import VisitorPass from '../components/VisitorPass';

interface HistoryPageProps {
  visitors: Visitor[];
  isLoading: boolean;
}

export default function HistoryPage({ visitors, isLoading }: HistoryPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [printingVisitor, setPrintingVisitor] = useState<Visitor | null>(null);
  const passRef = useRef<HTMLDivElement>(null);

  const getDateKey = (value: string | Date) => {
    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const filteredHistory = useMemo(() => {
    return visitors.filter(v => {
      const dateKey = getDateKey(v.timestamp);
      const matchesDate = (!fromDate || dateKey >= fromDate) && (!toDate || dateKey <= toDate);
      const matchesSearch =
        v.visitorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.contactNo.includes(searchTerm) ||
        v.company.toLowerCase().includes(searchTerm.toLowerCase());

      return v.status === 'OUT' && matchesDate && matchesSearch;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [visitors, searchTerm, fromDate, toDate]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePrint = async (visitor: Visitor) => {
    setPrintingVisitor(visitor);
    const toastId = toast.loading("Preparing pass for printing...");
    
    setTimeout(async () => {
      const element = document.getElementById(`visitor-pass-${visitor.id}`);
      if (!element) {
        toast.error("Could not find pass element", { id: toastId });
        setPrintingVisitor(null);
        return;
      }

      try {
        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff'
        });
        
        const imgData = canvas.toDataURL('image/png');
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);

        const doc = iframe.contentWindow?.document;
        if (doc) {
          doc.write(`
            <html>
              <head>
                <title>Print Visitor Pass</title>
                <style>
                  body { margin: 0; display: flex; justify-content: center; align-items: center; height: 100vh; }
                  img { max-width: 100%; height: auto; }
                  @page { size: auto; margin: 0mm; }
                </style>
              </head>
              <body>
                <img src="${imgData}" />
                <script>
                  window.onload = () => {
                    window.print();
                  };
                </script>
              </body>
            </html>
          `);
          doc.close();
          toast.success("Print dialog opened", { id: toastId });
          setTimeout(() => {
            if (document.body.contains(iframe)) document.body.removeChild(iframe);
          }, 2000);
        }
      } catch (error) {
        console.error('Error printing pass:', error);
        toast.error("Failed to generate print preview", { id: toastId });
      } finally {
        setPrintingVisitor(null);
      }
    }, 300);
  };

  const handleDownloadPDF = async (visitor: Visitor) => {
    setPrintingVisitor(visitor);
    const toastId = toast.loading("Generating PDF...");
    
    setTimeout(async () => {
      const element = document.getElementById(`visitor-pass-${visitor.id}`);
      if (!element) {
        toast.error("Could not find pass element", { id: toastId });
        setPrintingVisitor(null);
        return;
      }

      try {
        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff'
        });
        
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: [100, 150]
        });
        
        pdf.addImage(imgData, 'PNG', 0, 0, 100, 150);
        pdf.save(`VisitorPass_${visitor.visitorName.replace(/\s+/g, '_')}.pdf`);
        toast.success("PDF Downloaded", { id: toastId });
      } catch (error) {
        console.error('Error generating PDF:', error);
        toast.error("Failed to generate PDF", { id: toastId });
      } finally {
        setPrintingVisitor(null);
      }
    }, 300);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 md:space-y-6 md:p-8">
      {/* Hidden Pass for PDF Generation */}
      <div className="fixed -left-[9999px] top-0">
        {printingVisitor && <VisitorPass visitor={printingVisitor} />}
      </div>
      <div className="flex min-w-0 flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4">
        <div>
          <h1 className="text-[clamp(1.35rem,6vw,1.7rem)] md:text-2xl font-black md:font-bold text-slate-900 flex items-center gap-2 tracking-tight leading-tight">
            <HistoryIcon className="w-7 h-7 md:w-8 md:h-8 text-winter-slate" />
            Visitor History Log
          </h1>
          <p className="text-slate-500 text-sm leading-tight">Complete record of all visitor movements</p>
        </div>

        <div className="grid w-full gap-2 md:w-auto md:grid-cols-[180px_150px_150px]">
          <div className="relative min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search history..."
              className="w-full pl-10 pr-4 py-3 md:py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate outline-none transition-all shadow-sm"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <Calendar className="w-4 h-4 text-winter-slate" />
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-slate-700 outline-none"
            />
          </label>
          <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <Calendar className="w-4 h-4 text-winter-slate" />
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-slate-700 outline-none"
            />
          </label>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 min-w-0">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-white rounded-2xl h-48 md:h-64 animate-pulse border border-slate-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4 min-w-0">
          {filteredHistory.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-100 bg-white px-4 py-12 text-center text-sm italic text-slate-400">
              No completed visitor history found.
            </div>
          ) : filteredHistory.map((v) => (
            <motion.button
              type="button"
              layout
              key={v.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={() => setSelectedVisitor(v)}
              className="group min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative aspect-[4/3] bg-slate-100">
                {v.photo ? (
                  <img
                    src={v.photo}
                    alt={v.visitorName}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-50 text-slate-300">
                    <User className="h-9 w-9 opacity-40" />
                  </div>
                )}
                <span className="absolute right-2 top-2 rounded-full bg-slate-900/70 px-2 py-0.5 text-[9px] font-black uppercase text-white backdrop-blur">
                  OUT
                </span>
              </div>
              <div className="space-y-1 p-3">
                <h3 className="truncate text-sm font-black text-slate-900">{v.visitorName}</h3>
                <p className="truncate text-[11px] font-medium text-slate-500">{v.company}</p>
                <p className="text-[10px] font-bold uppercase text-winter-slate">{formatDate(v.timestamp).split(',')[0]}</p>
              </div>
            </motion.button>
          ))}
        </div>
      )}

      {/* Visitor Details Modal */}
      <AnimatePresence>
        {selectedVisitor && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-x-hidden p-3 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedVisitor(null)}
              className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedVisitor(null)}
                className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-slate-500 shadow-sm hover:bg-white hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="grid grid-cols-1 md:grid-cols-[240px_1fr]">
                <div className="relative h-64 bg-slate-100 md:h-full">
                  {selectedVisitor.photo ? (
                    <img
                      src={selectedVisitor.photo}
                      alt={selectedVisitor.visitorName}
                      className="h-full w-full cursor-zoom-in object-cover"
                      onClick={() => setSelectedImage(selectedVisitor.photo)}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <User className="h-16 w-16" />
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-slate-900/70 px-3 py-1 text-[10px] font-black uppercase text-white backdrop-blur">
                    OUT
                  </span>
                </div>
                <div className="space-y-4 p-5">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">{selectedVisitor.visitorName}</h3>
                    <p className="text-sm font-medium text-slate-500">{selectedVisitor.contactNo} • {selectedVisitor.company}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Entry</p>
                      <p className="text-sm font-bold text-slate-800">{formatDate(selectedVisitor.timestamp)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Exit</p>
                      <p className="text-sm font-bold text-slate-800">{selectedVisitor.exitTime ? formatDate(selectedVisitor.exitTime) : 'Still IN'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Purpose</p>
                      <p className="text-sm font-bold text-winter-slate">{selectedVisitor.purpose}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Meeting</p>
                      <p className="text-sm font-bold text-slate-800">{selectedVisitor.meetingPerson}</p>
                    </div>
                  </div>
                  {(selectedVisitor.remark || selectedVisitor.finalRemark || selectedVisitor.entryBy) && (
                    <div className="space-y-2 text-sm">
                      {selectedVisitor.entryBy && <p><span className="font-black text-slate-500">Entry By:</span> {selectedVisitor.entryBy}</p>}
                      {selectedVisitor.remark && <p><span className="font-black text-slate-500">Remark:</span> {selectedVisitor.remark}</p>}
                      {selectedVisitor.finalRemark && <p><span className="font-black text-slate-500">Exit Remark:</span> {selectedVisitor.finalRemark}</p>}
                    </div>
                  )}
                  <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                    <button
                      onClick={() => handlePrint(selectedVisitor)}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-sm font-bold text-indigo-600 hover:bg-indigo-100"
                    >
                      <Printer className="h-4 w-4" /> Print
                    </button>
                    <button
                      onClick={() => handleDownloadPDF(selectedVisitor)}
                      className="inline-flex items-center gap-2 rounded-xl bg-winter-slate px-3 py-2 text-sm font-bold text-white hover:bg-winter-dark"
                    >
                      <Download className="h-4 w-4" /> PDF
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Image Preview Modal */}
      <AnimatePresence>
        {selectedImage && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 overflow-x-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedImage(null)}
              className="absolute inset-0 bg-slate-900/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-4xl w-full max-h-[90vh] aspect-[3/4] md:aspect-video bg-white rounded-2xl overflow-hidden shadow-2xl"
            >
              <img 
                src={selectedImage} 
                alt="Preview" 
                className="w-full h-full object-contain bg-black"
                referrerPolicy="no-referrer"
              />
              <button 
                onClick={() => setSelectedImage(null)}
                className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-all"
              >
                <ImageIcon className="w-6 h-6" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
