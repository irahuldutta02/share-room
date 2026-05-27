import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check, Wifi, WifiOff, Users, Smartphone, Monitor, ChevronDown, Laptop } from 'lucide-react';
import { clientSessionId } from '../services/socketService';

export default function RoomHeader({ roomId, connectionStatus, users = [] }) {
  const [copied, setCopied] = useState(false);
  const [showUsersDropdown, setShowUsersDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const getFullRoomUrl = () => {
    return `${window.location.origin}/${roomId}`;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(getFullRoomUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  // Close dropdown on clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowUsersDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const isConnected = connectionStatus === 'Connected';

  return (
    <div className="bg-[#0c0c0e] border border-[#1e1e24] rounded-lg p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Left: Room Info */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
        <div>
          <span className="text-[10px] uppercase text-zinc-500 block mb-1 tracking-widest font-mono">ACTIVE ROOM</span>
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl font-bold font-mono tracking-wider text-white">
              {roomId}
            </span>
            <button
              onClick={handleCopyLink}
              title="Copy room sharing URL"
              className="p-1.5 rounded-md bg-[#18181b] border border-[#27272a] hover:border-zinc-500 hover:bg-zinc-900 text-zinc-400 hover:text-white transition-all cursor-pointer flex items-center justify-center"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="hidden sm:block h-8 w-[1px] bg-[#1e1e24]"></div>

        {/* Network connection status */}
        <div>
          <span className="text-[10px] uppercase text-zinc-500 block mb-1 tracking-widest font-mono">CONNECTION</span>
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border ${
              isConnected 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
            }`}>
              {isConnected ? (
                <>
                  <Wifi className="w-3 h-3 animate-pulse" />
                  <span>Sync Server Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" />
                  <span>Local Sync Only</span>
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Connected Users Dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setShowUsersDropdown(!showUsersDropdown)}
          className="w-full md:w-auto px-4 py-2 rounded-md bg-[#141416] border border-[#222226] hover:border-zinc-700 hover:bg-[#18181b] text-zinc-300 hover:text-white transition-all flex items-center justify-between md:justify-start gap-3 text-sm cursor-pointer font-mono"
        >
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>Active Devices:</span>
            <span className="font-bold text-white bg-[#222226] px-2 py-0.5 rounded-full text-xs">
              {users.length || 1}
            </span>
          </div>
          <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform ${showUsersDropdown ? 'rotate-180' : ''}`} />
        </button>

        {showUsersDropdown && (
          <div className="absolute right-0 mt-2 w-72 bg-[#0c0c0e] border border-[#1e1e24] rounded-lg shadow-xl shadow-black/60 py-2.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
            <div className="px-3 pb-2 mb-2 border-b border-[#1e1e24]">
              <span className="text-[10px] font-bold text-zinc-500 block uppercase tracking-wider font-mono">
                Connected Devices
              </span>
            </div>
            
            <div className="max-h-60 overflow-y-auto custom-scrollbar px-2 space-y-1">
              {users.length === 0 ? (
                <div className="py-2 px-3 text-xs text-zinc-500 flex items-center gap-2">
                  <Laptop className="w-3.5 h-3.5 text-zinc-600" />
                  <span>This Device (Primary Device)</span>
                </div>
              ) : (
                users.map((u, idx) => (
                  <div 
                    key={u.userId || idx} 
                    className="flex items-center justify-between p-2 rounded hover:bg-[#141416] text-xs font-mono"
                  >
                    <div className="flex items-center gap-2 text-zinc-300 truncate">
                      {u.name && u.name.includes('Mobile') ? (
                        <Smartphone className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                      ) : (
                        <Monitor className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                      )}
                      <span className="truncate">{u.name || 'Anonymous Peer'}</span>
                    </div>
                    {u.userId === clientSessionId ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 font-sans">Self</span>
                    ) : null}
                  </div>
                ))
              )}
            </div>
            
            <div className="mt-2 pt-2 border-t border-[#1e1e24] px-3">
              <p className="text-[9px] text-zinc-500 leading-normal font-sans">
                To sync files across devices, simply open this exact URL on your phone or another computer.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
