import React from 'react';
import { Terminal, Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-[#09090b] text-[#e4e4e7] font-mono flex flex-col selection:bg-[#27272a] selection:text-emerald-400">
      {/* Top Header */}
      <header className="border-b border-[#1e1e24] bg-[#0c0c0e] py-3.5 px-6 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 hover:text-white transition-colors group">
            <div className="p-1.5 rounded-md bg-[#18181b] border border-[#27272a] group-hover:border-emerald-500/50 transition-colors">
              <Terminal className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-wider uppercase text-zinc-100">
                share<span className="text-emerald-400">://</span>room
              </span>
              <span className="text-[10px] text-zinc-500">P2P Ephemeral File Share</span>
            </div>
          </Link>
          
          <div className="flex items-center gap-4 text-xs">
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 sm:px-6 flex flex-col">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1e1e24] bg-[#0c0c0e]/60 py-3.5 px-6 text-center text-[11px] text-zinc-600">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>&copy; {new Date().getFullYear()} share://room. All data cached in-memory.</span>
        </div>
      </footer>
    </div>
  );
}
