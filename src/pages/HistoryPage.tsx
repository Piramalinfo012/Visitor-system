import React, { useState, useMemo, useRef } from 'react';
import { History as HistoryIcon, Search, Calendar, Image as ImageIcon, Clock, User, Building2, Printer, Download } from 'lucide-react';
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
  const [printingVisitor, setPrintingVisitor] = useState<Visitor | null>(null);
  const passRef = useRef<HTMLDivElement>(null);

  const filteredHistory = useMemo(() => {
    return visitors.filter(v => 
      v.visitorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.contactNo.includes(searchTerm) ||
      v.company.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [visitors, searchTerm]);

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
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Hidden Pass for PDF Generation */}
      <div className="fixed -left-[9999px] top-0">
        {printingVisitor && <VisitorPass visitor={printingVisitor} />}
      </div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <HistoryIcon className="w-8 h-8 text-winter-slate" />
            Visitor History Log
          </h1>
          <p className="text-slate-500 text-sm">Complete record of all visitor movements</p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search history..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate outline-none transition-all shadow-sm"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-white rounded-2xl h-64 animate-pulse border border-slate-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHistory.map((v) => (
            <motion.div
              layout
              key={v.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="relative h-64 bg-slate-100">
                {v.photo ? (
                  <img 
                    src={v.photo} 
                    alt={v.visitorName} 
                    className="w-full h-full object-cover cursor-zoom-in transition-transform duration-500 hover:scale-110"
                    onClick={() => setSelectedImage(v.photo)}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 text-slate-300">
                    <User className="w-16 h-16 mb-2 opacity-20" />
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">No Image Available</span>
                  </div>
                )}
                <div className="absolute top-3 right-3">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm",
                    v.status === 'IN' ? "bg-winter-light text-winter-dark" : "bg-slate-200 text-slate-600"
                  )}>
                    {v.status}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg truncate">{v.visitorName}</h3>
                  <p className="text-sm text-slate-500 flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> {v.company}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-50">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Entry</p>
                    <p className="text-xs font-medium text-slate-700 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-winter-slate" /> {formatDate(v.timestamp).split(',')[1]}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Exit</p>
                    <p className="text-xs font-medium text-slate-700 flex items-center gap-1">
                      {v.exitTime ? (
                        <>
                          <Clock className="w-3 h-3 text-winter-muted" /> {formatDate(v.exitTime).split(',')[1]}
                        </>
                      ) : (
                        <span className="text-winter-slate">Still IN</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Purpose</p>
                    <p className="text-xs font-bold text-winter-slate">{v.purpose}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePrint(v)}
                      className="p-2 text-slate-400 hover:text-winter-slate hover:bg-slate-50 rounded-lg transition-all"
                      title="Print Pass"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownloadPDF(v)}
                      className="p-2 text-slate-400 hover:text-winter-slate hover:bg-slate-50 rounded-lg transition-all"
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <div className="text-right ml-2">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Date</p>
                      <p className="text-xs font-bold text-slate-700">{formatDate(v.timestamp).split(',')[0]}</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Image Preview Modal */}
      <AnimatePresence>
        {selectedImage && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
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
              className="relative max-w-4xl w-full aspect-video bg-white rounded-2xl overflow-hidden shadow-2xl"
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
