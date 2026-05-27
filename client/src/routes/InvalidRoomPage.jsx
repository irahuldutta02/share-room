import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function InvalidRoomPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center max-w-md mx-auto py-16 text-center">
      <div className="inline-flex p-4 rounded-full bg-rose-500/10 border border-rose-500/20 mb-6 text-rose-500">
        <ShieldAlert className="w-10 h-10" />
      </div>
      
      <h2 className="text-xl font-bold font-mono text-zinc-100 uppercase tracking-wide mb-2">
        Invalid Address Key
      </h2>
      
      <p className="text-xs text-zinc-500 font-sans leading-relaxed mb-8">
        The room ID in your URL path is invalid. Room IDs must be exactly **4 characters** long and contain only alphanumeric characters (letters and numbers). E.g. <code className="bg-zinc-900 border border-[#222226] text-zinc-300 px-1 py-0.5 rounded font-mono">/A1B2</code> or <code className="bg-zinc-900 border border-[#222226] text-zinc-300 px-1 py-0.5 rounded font-mono">/ROOM</code>.
      </p>

      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#18181b] border border-[#27272a] hover:border-zinc-500 hover:bg-[#202024] text-zinc-100 hover:text-white rounded text-xs font-bold font-mono transition-all cursor-pointer active:scale-[0.98]"
      >
        <ArrowLeft className="w-4 h-4 text-emerald-400" />
        <span>Return to Home Terminal</span>
      </Link>
    </div>
  );
}
