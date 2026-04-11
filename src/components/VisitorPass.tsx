import React from 'react';
import { Visitor } from '../types';
import { User, Building2, Calendar, Clock, ShieldCheck, MapPin } from 'lucide-react';
import { formatDate } from '../lib/utils';

interface VisitorPassProps {
  visitor: Visitor;
}

export default function VisitorPass({ visitor }: VisitorPassProps) {
  return (
    <div id={`visitor-pass-${visitor.id}`} className="w-[400px] bg-white border-2 border-winter-slate rounded-2xl overflow-hidden shadow-2xl p-6 font-sans text-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-slate-100 pb-4 mb-4">
        <div className="flex items-center gap-3">
          <img 
            src="https://i.ibb.co/Ldk6VSNP/PPPl-Logo.png" 
            alt="Logo" 
            className="h-10 object-contain"
            referrerPolicy="no-referrer"
          />
          <div>
            <h2 className="text-sm font-black leading-tight">PIRAMAL PETROLEUM</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Visitor Pass</p>
          </div>
        </div>
        <div className="bg-winter-slate text-white px-3 py-1 rounded-lg text-[10px] font-bold">
          #{visitor.id.substring(0, 6)}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex gap-6">
        {/* Photo */}
        <div className="w-32 h-32 rounded-xl border-2 border-slate-100 overflow-hidden bg-slate-50 shrink-0">
          {visitor.photo ? (
            <img 
              src={visitor.photo} 
              alt="Visitor" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300">
              <User className="w-12 h-12" />
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex-1 space-y-3">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Visitor Name</p>
            <p className="text-lg font-black text-slate-900 leading-tight">{visitor.visitorName}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Contact No</p>
            <p className="text-sm font-bold text-slate-700">{visitor.contactNo}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Company</p>
            <p className="text-sm font-bold text-slate-700 truncate">{visitor.company}</p>
          </div>
        </div>
      </div>

      {/* Footer Details */}
      <div className="mt-6 grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <User className="w-3 h-3" /> Meeting With
          </p>
          <p className="text-xs font-bold text-slate-800">{visitor.meetingPerson}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Purpose
          </p>
          <p className="text-xs font-bold text-slate-800">{visitor.purpose}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Calendar className="w-3 h-3" /> Date
          </p>
          <p className="text-xs font-bold text-slate-800">{formatDate(visitor.timestamp).split(',')[0]}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Clock className="w-3 h-3" /> Entry Time
          </p>
          <p className="text-xs font-bold text-slate-800">{formatDate(visitor.timestamp).split(',')[1]}</p>
        </div>
      </div>

      {/* Security Note */}
      <div className="mt-6 p-3 bg-slate-50 rounded-xl border border-slate-100">
        <p className="text-[8px] text-slate-500 text-center font-medium italic">
          This pass is valid for today only. Please wear it visibly at all times and return it to security upon exit.
        </p>
      </div>
    </div>
  );
}
