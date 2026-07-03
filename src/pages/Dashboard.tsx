import React, { useState, useEffect, useMemo, useRef } from 'react';
import { LayoutDashboard, Users, History, Settings, Bell, Search, LogOut, UserCheck as UserCheckIcon, TrendingUp, Calendar, Clock, ArrowRight, Printer, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion } from 'motion/react';
import html2canvas from 'html2canvas';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, Cell, PieChart, Pie, Legend
} from 'recharts';
import { cn } from '../lib/utils';
import VisitorForm from '../components/VisitorForm';
import VisitorTable from '../components/VisitorTable';
import ExitModal from '../components/ExitModal';
import VisitorPass from '../components/VisitorPass';
import VisitorsPage from './VisitorsPage';
import HistoryPage from './HistoryPage';
import { visitorService } from '../services/api';
import { Visitor, VisitorFormData, User as UserType } from '../types';

interface DashboardProps {
  user: UserType;
  onLogout: () => void;
}

type Page = 'dashboard' | 'visitors' | 'history';
type TimeRange = 'today' | 'all';

export default function Dashboard({ user, onLogout }: DashboardProps) {
  const [activePage, setActivePage] = useState<Page>('dashboard');
  const [timeRange, setTimeRange] = useState<TimeRange>('today');
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [exitVisitorId, setExitVisitorId] = useState<string | null>(null);
  const [printingVisitor, setPrintingVisitor] = useState<Visitor | null>(null);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [selectedStat, setSelectedStat] = useState<{ label: string; visitors: Visitor[] } | null>(null);

  const fetchVisitors = async (isSilent = false) => {
    try {
      if (!isSilent) setIsLoading(true);
      const data = await visitorService.getVisitors();
      setVisitors(data);
    } catch (error) {
      toast.error('Failed to load visitor data from sheet');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitors();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [activePage]);

  const getDateKey = (value: string | Date) => {
    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Filtered data based on timeRange
  const filteredData = useMemo(() => {
    if (timeRange === 'all') return [...visitors].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const todayKey = getDateKey(new Date());
    return visitors
      .filter(v => getDateKey(v.timestamp) === todayKey)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [visitors, timeRange]);

  // Chart Data: Purpose Breakdown
  const purposeData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredData.forEach(v => {
      counts[v.purpose] = (counts[v.purpose] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filteredData]);

  // Chart Data: Traffic Over Time (Last 7 Days)
  const trafficData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return getDateKey(d);
    });

    const counts: Record<string, number> = {};
    visitors.forEach(v => {
      const date = getDateKey(v.timestamp);
      counts[date] = (counts[date] || 0) + 1;
    });

    return last7Days.map(date => ({
      name: date.slice(8, 10) + '/' + date.slice(5, 7),
      entries: counts[date] || 0
    }));
  }, [visitors]);

  const handleNewEntry = async (data: VisitorFormData) => {
    try {
      setIsSubmitting(true);
      
      // Create a temporary optimistic visitor object to show in the UI immediately
      const optimisticVisitor: Visitor = {
        id: `TEMP-${Date.now()}`,
        visitorName: data.visitorName,
        contactNo: data.contactNo,
        company: data.company,
        purpose: data.purpose,
        meetingPerson: data.meetingPerson,
        remark: data.remark,
        status: 'IN',
        visitStatus: 'Pending',
        timestamp: new Date().toISOString(),
        photo: data.photo || '',
        entryBy: user.username,
        rowIndex: -1 // Temporary
      };

      // Update local state immediately for faster UI feedback
      setVisitors(prev => [optimisticVisitor, ...prev]);
      
      // Perform the actual save
      await visitorService.saveVisitor({ ...data, entryBy: user.username } as any);
      toast.success('Visitor entry recorded successfully');
      
      // Refresh to get the real data (with correct IDs and row indices)
      fetchVisitors(true); 
    } catch (error) {
      toast.error('Failed to save visitor entry');
      // Revert optimistic update on error
      fetchVisitors(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditVisitor = async (rowIndex: number, data: Partial<VisitorFormData>) => {
    try {
      setIsSubmitting(true);
      await visitorService.updateVisitor(rowIndex, data);
      toast.success('Visitor updated successfully');
      fetchVisitors(true);
    } catch (error) {
      toast.error('Failed to update visitor');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteVisitor = async (rowIndex: number) => {
    if (!window.confirm('Are you sure you want to delete this visitor?')) return;
    try {
      setIsSubmitting(true);
      await visitorService.deleteVisitor(rowIndex);
      toast.success('Visitor deleted successfully');
      fetchVisitors(true);
    } catch (error) {
      toast.error('Failed to delete visitor');
    } finally {
      setIsSubmitting(false);
    }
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

  const handleExitSubmit = async (remark: string, visitStatus: string) => {
    if (!exitVisitorId) return;
    try {
      setIsSubmitting(true);
      await visitorService.markExit(exitVisitorId, remark, visitStatus);
      setVisitors(prev => prev.map(visitor =>
        visitor.id === exitVisitorId
          ? { ...visitor, status: 'OUT', exitTime: new Date().toISOString(), visitStatus: visitStatus as any, finalRemark: remark }
          : visitor
      ));
      toast.success('Visitor marked as exited in sheet');
      setExitVisitorId(null);
      fetchVisitors(true); // Silent refresh
    } catch (error) {
      toast.error('Failed to process exit');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderDashboard = () => (
    <div className="space-y-5 md:space-y-8 animate-in fade-in duration-500">
      {/* Hidden Pass for PDF Generation */}
      <div className="fixed -left-[9999px] top-0">
        {printingVisitor && <VisitorPass visitor={printingVisitor} />}
      </div>
      {/* Header with Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 md:gap-4">
        <div>
          <h2 className="text-[clamp(1.12rem,5vw,1.42rem)] md:text-2xl font-black md:font-bold text-slate-900 tracking-tight md:tracking-normal leading-tight drop-shadow-sm">Dashboard Overview</h2>
          <p className="text-slate-500 text-[clamp(0.68rem,3.2vw,0.78rem)] md:text-sm leading-tight">Real-time visitor analytics and monitoring</p>
        </div>
        <div className="flex bg-white/90 p-1 rounded-2xl border border-slate-200 shadow-md shadow-slate-200/60 self-start backdrop-blur">
          <button 
            onClick={() => setTimeRange('today')}
            className={cn(
              "px-4 md:px-4 py-2 md:py-2 rounded-xl text-xs md:text-sm font-black transition-all active:scale-95",
              timeRange === 'today' ? "bg-winter-slate text-white shadow-lg shadow-winter-slate/25" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            Today
          </button>
          <button 
            onClick={() => setTimeRange('all')}
            className={cn(
              "px-4 md:px-4 py-2 md:py-2 rounded-xl text-xs md:text-sm font-black transition-all active:scale-95",
              timeRange === 'all' ? "bg-winter-slate text-white shadow-lg shadow-winter-slate/25" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
        {[
          { label: 'Total Visitors', value: filteredData.length, icon: Users, color: 'dark', data: filteredData },
          { label: 'Currently IN', value: filteredData.filter(v => v.status === 'IN').length, icon: UserCheckIcon, color: 'slate', data: filteredData.filter(v => v.status === 'IN') },
          { label: 'Checked OUT', value: filteredData.filter(v => v.status === 'OUT').length, icon: LogOut, color: 'muted', data: filteredData.filter(v => v.status === 'OUT') },
          { label: 'Avg. Duration', value: '45m', icon: Clock, color: 'light', data: null },
        ].map((stat, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.label}
            onClick={() => stat.data && setSelectedStat({ label: stat.label, visitors: stat.data })}
            role={stat.data ? 'button' : undefined}
            tabIndex={stat.data ? 0 : undefined}
            className={cn(
              "group min-w-0 bg-gradient-to-br from-white via-white to-slate-50/80 p-4 md:p-6 rounded-2xl shadow-md shadow-slate-200/60 border border-white flex flex-col md:flex-row items-start md:items-center gap-3 md:gap-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/80",
              stat.data && "cursor-pointer active:scale-[0.98]"
            )}
          >
            <div className={cn(
              "w-11 h-11 md:w-12 md:h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110",
              stat.color === 'dark' && "bg-winter-dark/10 text-winter-dark shadow-inner",
              stat.color === 'slate' && "bg-winter-slate/10 text-winter-slate shadow-inner",
              stat.color === 'muted' && "bg-winter-muted/10 text-winter-muted shadow-inner",
              stat.color === 'light' && "bg-winter-light/10 text-winter-dark shadow-inner",
            )}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs md:text-sm font-bold text-slate-500">{stat.label}</p>
              <p className="text-[clamp(1.12rem,5vw,1.42rem)] md:text-2xl font-black md:font-bold text-slate-900 tracking-tight md:tracking-normal leading-tight drop-shadow-sm">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 min-w-0">
        {/* Traffic Chart */}
        <div className="min-w-0 bg-gradient-to-br from-white via-white to-slate-50/70 p-4 md:p-6 rounded-2xl md:rounded-3xl border border-white shadow-md shadow-slate-200/60">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <h3 className="text-sm md:text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-winter-slate" />
              Visitor Traffic (Last 7 Days)
            </h3>
          </div>
          <div className="h-52 md:h-64 w-full min-h-[208px] md:min-h-[256px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trafficData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12 }} 
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="entries" 
                  stroke="#2c3e50" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: '#2c3e50', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Purpose Breakdown */}
        <div className="min-w-0 bg-gradient-to-br from-white via-white to-slate-50/70 p-4 md:p-6 rounded-2xl md:rounded-3xl border border-white shadow-md shadow-slate-200/60">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <h3 className="text-sm md:text-base font-bold text-slate-900 flex items-center gap-2">
              <Search className="w-5 h-5 text-winter-slate" />
              Purpose Breakdown
            </h3>
          </div>
          <div className="h-52 md:h-64 w-full min-h-[208px] md:min-h-[256px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={purposeData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }}
                  width={100}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                  {purposeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#34495e' : '#95a5a6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 min-w-0">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 md:p-6 border-b border-slate-50 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Recent Activity</h3>
            <button 
              onClick={() => setActivePage('history')}
              className="text-winter-slate text-xs md:text-sm font-bold flex items-center gap-1 hover:underline"
            >
              View All <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {filteredData.slice(0, 5).map((v) => (
              <div key={v.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-all">
                <div className="flex items-center gap-3 md:gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold overflow-hidden border border-slate-100">
                    {v.photo ? (
                      <img 
                        src={v.photo} 
                        alt={v.visitorName} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      v.visitorName.substring(0, 1)
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-xs md:text-sm">{v.visitorName}</p>
                    <p className="text-[11px] md:text-xs text-slate-500">{v.company} â€¢ {v.purpose}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => handlePrint(v)}
                    className="p-2 text-slate-400 hover:text-winter-slate hover:bg-slate-100 rounded-lg transition-all"
                    title="Print Pass"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                  <div className="text-right">
                    <p className="text-[11px] md:text-xs font-bold text-slate-700">{new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    <span className={cn(
                      "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full",
                      v.status === 'IN' ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                    )}>
                      {v.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {filteredData.length === 0 && (
              <div className="p-8 md:p-12 text-center text-slate-400 italic text-xs md:text-sm">
                No activity recorded for this period.
              </div>
            )}
          </div>
        </div>

        <div className="bg-winter-dark p-5 md:p-8 rounded-2xl md:rounded-3xl text-white space-y-4 md:space-y-6 flex flex-col justify-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-3xl" />
          <div className="relative z-10 space-y-4">
            <h3 className="text-base md:text-xl font-bold">Quick Actions</h3>
            <p className="text-white/60 text-xs md:text-sm">Commonly used features for gate security management.</p>
            <div className="space-y-3">
              <button 
                onClick={() => setActivePage('visitors')}
                className="w-full py-3 bg-winter-slate text-white rounded-xl font-bold hover:bg-white hover:text-winter-dark transition-all flex items-center justify-center gap-2"
              >
                <Users className="w-5 h-5" /> Active Visitors
              </button>
              <button 
                onClick={() => setActivePage('history')}
                className="w-full py-3 bg-white/10 text-white border border-white/20 rounded-xl font-bold hover:bg-white/20 transition-all flex items-center justify-center gap-2"
              >
                <History className="w-5 h-5" /> View Logs
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return renderDashboard();
      case 'visitors':
        return (
          <VisitorsPage 
            visitors={visitors} 
            onExit={(id) => setExitVisitorId(id)} 
            onEdit={handleEditVisitor}
            onDelete={user.role?.toUpperCase() === 'USER' ? undefined : handleDeleteVisitor}
            isLoading={isLoading} 
            onNewEntry={handleNewEntry}
            isSubmitting={isSubmitting}
          />
        );
      case 'history':
        return (
          <HistoryPage 
            visitors={visitors} 
            isLoading={isLoading} 
          />
        );
      default:
        return <div className="p-8 text-center text-slate-500">Page under construction</div>;
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-100 md:bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 bg-winter-dark flex-col shrink-0">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-winter-slate rounded-xl flex items-center justify-center shadow-lg shadow-winter-slate/20">
              <LayoutDashboard className="text-white w-6 h-6" />
            </div>
            <span className="text-white font-bold text-xl tracking-tight">Visitor FMS</span>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => setActivePage('dashboard')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all",
              activePage === 'dashboard' ? "bg-winter-slate text-white" : "text-white/60 hover:text-white hover:bg-white/10"
            )}
          >
            <LayoutDashboard className="w-5 h-5" /> Dashboard
          </button>
          <button 
            onClick={() => setActivePage('visitors')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all",
              activePage === 'visitors' ? "bg-winter-slate text-white" : "text-white/60 hover:text-white hover:bg-white/10"
            )}
          >
            <Users className="w-5 h-5" /> Visitors
          </button>
          <button 
            onClick={() => setActivePage('history')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all",
              activePage === 'history' ? "bg-winter-slate text-white" : "text-white/60 hover:text-white hover:bg-white/10"
            )}
          >
            <History className="w-5 h-5" /> History
          </button>
          <button 
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-winter-light hover:text-white hover:bg-winter-light/20 rounded-xl font-medium transition-all"
          >
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </nav>
        <div className="p-4 border-t border-white/10">
          <div className="bg-white/5 rounded-xl p-4">
            <p className="text-xs text-white/40 uppercase font-bold mb-2">Gate Security</p>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/60 text-xs font-bold">
                {user.username.substring(0, 2).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm text-white font-medium truncate">{user.username}</p>
                <p className="text-xs text-white/40">{user.role}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="fixed md:sticky top-0 left-0 right-0 md:left-auto md:right-auto z-50 w-full bg-white/95 md:bg-white/80 backdrop-blur-xl border-b border-slate-200 px-4 md:px-8 py-2.5 md:py-4 flex items-center justify-between shadow-[0_8px_24px_rgba(15,23,42,0.08)] md:shadow-none">
          <div className="flex items-center gap-3 md:gap-4 min-w-0">

            <div className="flex items-center gap-3 md:gap-4 min-w-0">
              <img 
                src="https://i.ibb.co/Ldk6VSNP/PPPl-Logo.png" 
                alt="Piramal Petroleum Logo" 
                className="h-9 w-9 md:h-12 md:w-auto object-contain rounded-full"
                referrerPolicy="no-referrer"
              />
              <span className="sm:hidden text-slate-900 font-black text-lg tracking-tight">PPPL</span>
              <div className="hidden sm:block">
                <h1 className="text-slate-900 font-extrabold text-lg md:text-xl leading-tight">
                  PIRAMAL PETROLEUM PVT. LTD
                </h1>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-widest">
                  Industrial Visitor Management
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 md:gap-4">
            <button 
              onClick={fetchVisitors}
              className="h-10 w-10 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all relative"
            >
              <RefreshCcwIcon className={cn("w-5 h-5", isLoading && "animate-spin")} />
            </button>
            <button className="h-10 w-10 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white" />
            </button>
            <div className="h-8 w-[1px] bg-slate-200 mx-1 hidden sm:block" />
            <div className="relative min-w-0">
              <button
                onClick={() => setIsAccountMenuOpen(prev => !prev)}
                className="flex items-center gap-2 min-w-0 rounded-2xl border border-slate-200 bg-slate-50/90 p-1 pr-2 shadow-sm transition-all hover:border-winter-slate/30 hover:bg-white"
                title="Account"
              >
                <div className="hidden min-[360px]:block text-right min-w-0 pl-2">
                  <p className="text-xs md:text-sm font-bold text-slate-900 truncate max-w-[72px] md:max-w-none">{user.username}</p>
                  <p className="text-[9px] md:text-[10px] text-emerald-600 font-bold uppercase truncate">{user.role}</p>
                </div>
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200 flex items-center justify-center text-slate-600 font-bold text-sm md:text-base shrink-0 shadow-sm">
                  {user.username.substring(0, 2).toUpperCase()}
                </div>
              </button>
              {isAccountMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-sm font-bold text-slate-900 truncate">{user.username}</p>
                    <p className="text-[10px] font-bold uppercase text-emerald-600 truncate">{user.role}</p>
                  </div>
                  <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm font-bold text-rose-500 hover:bg-rose-50 transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dashboard Body */}
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 pt-20 pb-28 md:p-8">
          {renderPage()}
        </div>
      </main>
      <nav className="safe-bottom-nav fixed bottom-0 left-0 right-0 z-40 grid grid-cols-3 gap-1 border-t border-slate-200 bg-white/95 px-2 sm:px-3 pt-2 shadow-[0_-10px_30px_rgba(15,23,42,0.12)] backdrop-blur md:hidden">
        <button
          onClick={() => setActivePage('dashboard')}
          className={cn(
            "min-w-0 flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[clamp(0.58rem,2.6vw,0.68rem)] font-bold transition-all",
            activePage === 'dashboard' ? "bg-winter-slate text-white" : "text-slate-500"
          )}
        >
          <LayoutDashboard className="w-5 h-5" />
          Dashboard
        </button>
        <button
          onClick={() => setActivePage('visitors')}
          className={cn(
            "min-w-0 flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[clamp(0.58rem,2.6vw,0.68rem)] font-bold transition-all",
            activePage === 'visitors' ? "bg-winter-slate text-white" : "text-slate-500"
          )}
        >
          <Users className="w-5 h-5" />
          Visitors
        </button>
        <button
          onClick={() => setActivePage('history')}
          className={cn(
            "min-w-0 flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[clamp(0.58rem,2.6vw,0.68rem)] font-bold transition-all",
            activePage === 'history' ? "bg-winter-slate text-white" : "text-slate-500"
          )}
        >
          <History className="w-5 h-5" />
          History
        </button>

      </nav>

      {selectedStat && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 md:p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setSelectedStat(null)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="relative w-full max-w-2xl max-h-[82vh] overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">{selectedStat.label}</h3>
                <p className="text-xs font-bold text-slate-500">{selectedStat.visitors.length} records found</p>
              </div>
              <button
                onClick={() => setSelectedStat(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-white hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[68vh] divide-y divide-slate-100 overflow-y-auto">
              {selectedStat.visitors.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm italic text-slate-400">No data found.</div>
              ) : selectedStat.visitors.map(visitor => (
                <div key={visitor.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {visitor.photo ? (
                      <img src={visitor.photo} alt={visitor.visitorName} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <Users className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black text-slate-900">{visitor.visitorName}</p>
                    <p className="truncate text-xs font-medium text-slate-500">{visitor.contactNo} • {visitor.company}</p>
                    <p className="truncate text-[11px] font-bold text-winter-slate">{visitor.purpose} • {visitor.meetingPerson}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className={cn(
                      "inline-flex rounded-full px-2 py-0.5 text-[10px] font-black uppercase",
                      visitor.status === 'IN' ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    )}>
                      {visitor.status}
                    </span>
                    <p className="mt-1 text-[10px] font-bold text-slate-500">
                      {new Date(visitor.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
      <ExitModal 
        isOpen={!!exitVisitorId} 
        onClose={() => setExitVisitorId(null)} 
        onSubmit={handleExitSubmit}
        isLoading={isSubmitting}
      />
    </div>
  );
}

function RefreshCcwIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}
