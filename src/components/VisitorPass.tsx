import React from 'react';
import { Visitor } from '../types';
import { User, Building2, Calendar, Clock, ShieldCheck, MapPin } from 'lucide-react';
import { formatDate } from '../lib/utils';

interface VisitorPassProps {
  visitor: Visitor;
}

export default function VisitorPass({ visitor }: VisitorPassProps) {
  return (
    <div id={`visitor-pass-${visitor.id}`} className="w-[320px] bg-white border-2 border-winter-slate rounded-xl overflow-hidden shadow-2xl p-4 font-sans text-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <img 
            src="https://i.ibb.co/Ldk6VSNP/PPPl-Logo.png" 
            alt="Logo" 
            className="h-8 object-contain"
            referrerPolicy="no-referrer"
          />
          <div>
            <h2 className="text-xs font-black leading-tight">PIRAMAL PETROLEUM</h2>
            <p className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Visitor Pass</p>
          </div>
        </div>
        <div className="bg-winter-slate text-white px-2.5 py-1 rounded-lg text-[9px] font-bold">
          #{visitor.id.substring(0, 6)}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex gap-4">
        {/* Photo */}
        <div className="w-24 h-28 rounded-xl border-2 border-slate-100 overflow-hidden bg-slate-50 shrink-0">
          {visitor.photo ? (
            <img 
              src={visitor.photo} 
              alt="Visitor" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300">
              <User className="w-10 h-10" />
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Visitor Name</p>
            <p className="text-base font-black text-slate-900 leading-tight break-words">{visitor.visitorName}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Contact No</p>
            <p className="text-xs font-bold text-slate-700 break-words">{visitor.contactNo}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Company</p>
            <p className="text-xs font-bold text-slate-700 leading-tight break-words whitespace-normal">{visitor.company}</p>
          </div>
        </div>
      </div>

      {/* Footer Details */}
      <div className="mt-4 grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <User className="w-3 h-3" /> Meeting With
          </p>
          <p className="text-[11px] font-bold text-slate-800 leading-tight break-words">{visitor.meetingPerson}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Purpose
          </p>
          <p className="text-[11px] font-bold text-slate-800 leading-tight break-words">{visitor.purpose}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Calendar className="w-3 h-3" /> Date
          </p>
          <p className="text-[11px] font-bold text-slate-800 leading-tight break-words">{formatDate(visitor.timestamp).split(',')[0]}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Clock className="w-3 h-3" /> Entry Time
          </p>
          <p className="text-[11px] font-bold text-slate-800 leading-tight break-words">{formatDate(visitor.timestamp).split(',')[1]}</p>
        </div>
      </div>

      {/* Security Note */}
      <div className="mt-4 p-2 bg-slate-50 rounded-xl border border-slate-100">
        <p className="text-[7px] text-slate-500 text-center font-medium italic leading-snug">
          This pass is valid for today only. Please wear it visibly at all times and return it to security upon exit.
        </p>
      </div>
    </div>
  );
}
