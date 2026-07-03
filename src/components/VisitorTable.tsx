import React, { useState, useRef } from 'react';
import { Search, LogOut, Eye, Clock, User, Building2, Printer, Download, X, Edit2, Trash2, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Visitor, VisitorFormData } from '../types';
import { cn, formatDate } from '../lib/utils';
import VisitorPass from './VisitorPass';

interface VisitorTableProps {
  visitors: Visitor[];
  onExit: (id: string) => void;
  onEdit?: (rowIndex: number, data: Partial<VisitorFormData>) => Promise<void>;
  onDelete?: (rowIndex: number) => Promise<void>;
  isLoading: boolean;
}

export default function VisitorTable({ visitors, onExit, onEdit, onDelete, isLoading }: VisitorTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [printingVisitor, setPrintingVisitor] = useState<Visitor | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<VisitorFormData>>({});
  const passRef = useRef<HTMLDivElement>(null);

  const filteredVisitors = visitors.filter(v => 
    v.contactNo.includes(searchTerm) ||
    v.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.meetingPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.entryBy || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.visitorName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDownloadPDF = async (visitor: Visitor) => {
    setPrintingVisitor(visitor);
    
    // Small delay to ensure the pass is rendered in the DOM
    setTimeout(async () => {
      const element = document.getElementById(`visitor-pass-${visitor.id}`);
      if (!element) return;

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
          format: [86, 120]
        });

        pdf.addImage(imgData, 'PNG', 0, 0, 86, 120);
        pdf.save(`Visitor_Pass_${visitor.visitorName.replace(/\s+/g, '_')}.pdf`);
      } catch (error) {
        console.error('Error generating PDF:', error);
      } finally {
        setPrintingVisitor(null);
      }
    }, 100);
  };

  const handlePrint = async (visitor: Visitor) => {
    setPrintingVisitor(visitor);
    const toastId = toast.loading("Preparing pass for printing...");
    
    // Small delay to ensure the pass is rendered in the DOM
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
        
        // Create a hidden iframe for printing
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
                  body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #fff; }
                  img { width: 86mm; height: auto; display: block; }
                  @page { size: 86mm 120mm; margin: 0mm; }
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
          
          // Give it some time to print then remove the iframe
          setTimeout(() => {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
          }, 2000);
        }
      } catch (error) {
        console.error('Error printing pass:', error);
        toast.error("Failed to generate print preview", { id: toastId });
      } finally {
        setPrintingVisitor(null);
      }
    }, 100);
  };

  const handleStartEdit = (visitor: Visitor) => {
    setEditingId(visitor.id);
    setEditData({
      visitorName: visitor.visitorName,
      contactNo: visitor.contactNo,
      company: visitor.company,
      purpose: visitor.purpose,
      meetingPerson: visitor.meetingPerson,
      remark: visitor.remark || ''
    });
  };

  const handleSaveEdit = async (visitor: Visitor) => {
    if (!onEdit || !visitor.rowIndex) return;
    await onEdit(visitor.rowIndex, editData);
    setEditingId(null);
  };

  const handleDelete = async (visitor: Visitor) => {
    if (!onDelete || !visitor.rowIndex) return;
    await onDelete(visitor.rowIndex);
  };

  return (
    <div className="w-full max-w-full space-y-3 md:space-y-2">
      {/* Hidden Pass for PDF Generation */}
      <div className="fixed -left-[9999px] top-0">
        {printingVisitor && <VisitorPass visitor={printingVisitor} />}
      </div>

      {/* Search Bar */}
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name, contact, company..."
          className="w-full min-w-0 pl-10 pr-4 py-3 md:py-2 text-base md:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-winter-slate outline-none transition-all shadow-sm"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="md:hidden space-y-3 w-full max-w-full">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-xl border border-slate-100 bg-white p-3">
              <div className="h-14 bg-slate-100 rounded-lg" />
            </div>
          ))
        ) : filteredVisitors.length === 0 ? (
          <div className="rounded-xl border border-slate-100 bg-white px-4 py-10 text-center text-sm italic text-slate-400">
            No visitors found matching your search.
          </div>
        ) : (
          filteredVisitors.map((visitor) => (
            <motion.div
              layout
              key={visitor.id}
              className="w-full min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm space-y-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 cursor-zoom-in shrink-0"
                  onClick={() => visitor.photo && setSelectedPhoto(visitor.photo)}
                >
                  {visitor.photo ? (
                    <img
                      src={visitor.photo}
                      alt="Visitor"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-300">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 truncate">{visitor.visitorName}</p>
                      <p className="text-xs text-slate-500 truncate">{visitor.contactNo} - {visitor.company}</p>
                      {visitor.entryBy && <p className="text-[10px] font-bold uppercase text-winter-slate truncate">Entry By: {visitor.entryBy}</p>}
                    </div>
                    <span className={cn(
                      "shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider",
                      visitor.status === 'IN'
                        ? "bg-winter-light/30 text-winter-slate"
                        : "bg-winter-muted/30 text-winter-dark"
                    )}>
                      {visitor.status}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="font-bold uppercase text-slate-400">Purpose</p>
                      <p className="font-semibold text-slate-700">{visitor.purpose}</p>
                    </div>
                    <div>
                      <p className="font-bold uppercase text-slate-400">Meeting</p>
                      <p className="font-semibold text-slate-700 truncate">{visitor.meetingPerson}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500 flex items-center gap-1 font-bold">
                    <Clock className="w-3 h-3 text-winter-slate" /> IN: {formatDate(visitor.timestamp)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2">
                {onEdit && visitor.status === 'IN' && (
                  <button
                    onClick={() => handleStartEdit(visitor)}
                    className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all shadow-sm active:scale-95"
                    title="Edit Visitor"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={() => handleDelete(visitor)}
                    className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-all shadow-sm active:scale-95"
                    title="Delete Visitor"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
                <button
                  onClick={() => handlePrint(visitor)}
                  disabled={printingVisitor !== null}
                  className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all shadow-sm active:scale-95"
                  title="Print Pass"
                >
                  <Printer className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleDownloadPDF(visitor)}
                  disabled={printingVisitor !== null}
                  className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all shadow-sm active:scale-95"
                  title="Download Pass"
                >
                  <Download className="w-5 h-5" />
                </button>
                {visitor.status === 'IN' ? (
                  <button
                    onClick={() => onExit(visitor.rowIndex?.toString() || visitor.id)}
                    className="inline-flex min-w-[72px] items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 text-white rounded-xl text-sm font-black hover:bg-emerald-700 transition-all active:scale-95 shadow-md shadow-emerald-600/20"
                  >
                    <LogOut className="w-4 h-4" />
                    OUT
                  </button>
                ) : (
                  <span className="text-[10px] text-slate-400 font-black uppercase italic">Done</span>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
      {/* Table Container */}
      <div className="hidden md:block w-full max-w-full bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="responsive-scroll">
          <table className="w-full min-w-[800px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-4 py-2.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Visitor</th>
                <th className="px-4 py-2.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Purpose</th>
                <th className="px-4 py-2.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Meeting With</th>
                <th className="px-4 py-2.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-2.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Timestamps</th>
                <th className="px-4 py-2.5 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-6 py-8">
                      <div className="h-12 bg-slate-100 rounded-lg w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredVisitors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                    No visitors found matching your search.
                  </td>
                </tr>
              ) : (
                filteredVisitors.map((visitor) => (
                  <motion.tr 
                    layout
                    key={visitor.id} 
                    className="hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-3">
                        <div 
                          className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 cursor-zoom-in group/photo shrink-0"
                          onClick={() => visitor.photo && setSelectedPhoto(visitor.photo)}
                        >
                          {visitor.photo ? (
                            <img 
                              src={visitor.photo} 
                              alt="Visitor" 
                              className="w-full h-full object-cover transition-transform duration-300 group-hover/photo:scale-125" 
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-300">
                              <User className="w-6 h-6" />
                            </div>
                          )}
                          {visitor.photo && (
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="w-4 h-4 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          {editingId === visitor.id ? (
                            <div className="w-full max-w-full space-y-3 md:space-y-2">
                              <input
                                className="w-full px-2 py-1 text-sm border rounded"
                                value={editData.visitorName}
                                onChange={e => setEditData({ ...editData, visitorName: e.target.value })}
                              />
                              <div className="flex gap-2">
                                <input
                                  className="w-1/2 px-2 py-1 text-xs border rounded"
                                  value={editData.contactNo}
                                  onChange={e => setEditData({ ...editData, contactNo: e.target.value })}
                                />
                                <input
                                  className="w-1/2 px-2 py-1 text-xs border rounded"
                                  value={editData.company}
                                  onChange={e => setEditData({ ...editData, company: e.target.value })}
                                />
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="font-bold text-slate-900 truncate">{visitor.visitorName}</p>
                              <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
                                {visitor.contactNo} • {visitor.company}
                              </p>
                              {visitor.entryBy && <p className="text-[10px] font-bold uppercase text-winter-slate truncate">Entry By: {visitor.entryBy}</p>}
                            </>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      {editingId === visitor.id ? (
                        <div className="w-full max-w-full space-y-3 md:space-y-2">
                          <select
                            className="w-full px-2 py-1 text-xs border rounded"
                            value={editData.purpose}
                            onChange={e => setEditData({ ...editData, purpose: e.target.value })}
                          >
                            <option value="Meeting">Meeting</option>
                            <option value="Delivery">Delivery</option>
                            <option value="Interview">Interview</option>
                            <option value="Service / Repair">Service / Repair</option>
                            <option value="Other">Other</option>
                          </select>
                          <input
                            className="w-full px-2 py-1 text-xs border rounded"
                            value={editData.remark}
                            onChange={e => setEditData({ ...editData, remark: e.target.value })}
                          />
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-slate-700 font-bold">{visitor.purpose}</p>
                          {visitor.remark && <p className="text-xs text-slate-400 truncate max-w-[150px]">{visitor.remark}</p>}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editingId === visitor.id ? (
                        <input
                          className="w-full px-2 py-1 text-xs border rounded"
                          value={editData.meetingPerson}
                          onChange={e => setEditData({ ...editData, meetingPerson: e.target.value })}
                        />
                      ) : (
                        <div className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                          <User className="w-4 h-4 text-slate-400" />
                          {visitor.meetingPerson}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2">
                        <span className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider",
                          visitor.status === 'IN' 
                            ? "bg-winter-light/30 text-winter-slate" 
                            : "bg-winter-muted/30 text-winter-dark"
                        )}>
                        {visitor.status}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="space-y-1">
                        <p className="text-[10px] text-slate-500 flex items-center gap-1 font-bold">
                          <Clock className="w-3 h-3 text-winter-slate" /> IN: {formatDate(visitor.timestamp)}
                        </p>
                        {visitor.exitTime && (
                          <p className="text-[10px] text-slate-500 flex items-center gap-1 font-bold">
                            <Clock className="w-3 h-3 text-winter-muted" /> OUT: {formatDate(visitor.exitTime)}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {editingId === visitor.id ? (
                          <>
                            <button
                              onClick={() => handleSaveEdit(visitor)}
                              className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                              title="Save Changes"
                            >
                              <Save className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg transition-all"
                              title="Cancel"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </>
                        ) : (
                          <>
                            {onEdit && visitor.status === 'IN' && (
                              <button
                                onClick={() => handleStartEdit(visitor)}
                                className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all shadow-sm active:scale-95"
                                title="Edit Visitor"
                              >
                                <Edit2 className="w-5 h-5" />
                              </button>
                            )}
                            {onDelete && (
                              <button
                                onClick={() => handleDelete(visitor)}
                                className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-all shadow-sm active:scale-95"
                                title="Delete Visitor"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            )}
                            <button
                              onClick={() => handlePrint(visitor)}
                              disabled={printingVisitor !== null}
                              className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all shadow-sm active:scale-95"
                              title="Print Pass"
                            >
                              <Printer className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleDownloadPDF(visitor)}
                              disabled={printingVisitor !== null}
                              className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all shadow-sm active:scale-95"
                              title="Download Pass"
                            >
                              <Download className="w-5 h-5" />
                            </button>
                            {visitor.status === 'IN' ? (
                              <button
                                onClick={() => onExit(visitor.rowIndex?.toString() || visitor.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white rounded-xl text-sm font-black hover:bg-emerald-700 transition-all active:scale-95 shadow-md shadow-emerald-600/20"
                              >
                                <LogOut className="w-4 h-4" />
                                OUT
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-black uppercase italic">
                                Done
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Photo Preview Modal */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-3xl w-full max-h-[90vh] bg-white rounded-3xl overflow-hidden shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <img 
                src={selectedPhoto} 
                alt="Visitor Large" 
                className="w-full h-auto max-h-[80vh] object-contain bg-slate-50" 
                referrerPolicy="no-referrer"
              />
              <button 
                onClick={() => setSelectedPhoto(null)}
                className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white p-2 rounded-full backdrop-blur-md transition-all shadow-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
