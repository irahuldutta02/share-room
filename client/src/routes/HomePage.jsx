import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Terminal, FolderGit, Plus, CornerDownLeft, AlertCircle } from 'lucide-react';
import { generateRoomId, isValidRoomId } from '../utils/roomUtils';
import Layout from '../components/Layout';

export default function HomePage() {
  const [roomId, setRoomId] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    // Keep only alphanumeric characters and uppercase them
    const val = e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    
    // Limit to exactly 4 characters
    if (val.length <= 4) {
      setRoomId(val);
      setError('');
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!roomId) {
      setError('Please enter a room ID.');
      return;
    }
    
    if (!isValidRoomId(roomId)) {
      setError('Room ID must be exactly 4 alphanumeric characters.');
      return;
    }

    navigate(`/${roomId}`);
  };



  return (
    <Layout>
      <div className="flex-grow flex flex-col items-center justify-center max-w-lg mx-auto py-8 w-full">
      
      {/* Brand Title */}
      <div className="text-center mb-8">
        <div className="inline-flex p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 mb-4 animate-pulse">
          <FolderGit className="w-8 h-8 text-emerald-400" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-wider font-mono text-zinc-100 uppercase">
          share<span className="text-emerald-400">://</span>room
        </h1>
        <p className="text-xs text-zinc-500 font-sans mt-2 max-w-sm mx-auto leading-relaxed">
          Instantly sync folders and files across devices in the same room. Zero installation. Fully client-contained.
        </p>
      </div>

      {/* Connection Console */}
      <div className="w-full bg-[#0c0c0e] border border-[#1e1e24] rounded-xl p-6 shadow-2xl shadow-black/80 font-mono">
        <div className="flex items-center gap-1.5 mb-6 text-zinc-600 text-xs select-none">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500/30 border border-rose-500/40"></span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500/30 border border-amber-500/40"></span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500/30 border border-emerald-500/40"></span>
          <span className="ml-2 font-mono">session_manager.sh</span>
        </div>

        <form onSubmit={handleJoin} className="space-y-5">
          <div>
            <label className="block text-[10px] text-zinc-500 uppercase tracking-widest mb-2 font-bold">
              Enter 4-Character Room ID
            </label>
            <div className="relative">
              <span className="absolute left-3.5 inset-y-0 flex items-center text-emerald-400 font-bold">$</span>
              <input
                type="text"
                placeholder="ROOM"
                value={roomId}
                onChange={handleInputChange}
                className="w-full pl-8 pr-12 py-3 bg-[#121214] border border-[#222226] focus:border-emerald-500/60 rounded text-base text-zinc-100 tracking-widest placeholder-zinc-700 font-bold focus:outline-none transition-all uppercase"
                maxLength={4}
              />
              <div className="absolute right-3 inset-y-0 flex items-center text-[10px] text-zinc-600">
                {roomId.length}/4
              </div>
            </div>
          </div>

          {/* Validation Feedback */}
          {error && (
            <div className="flex items-start gap-2 p-3 rounded bg-rose-500/5 border border-rose-500/10 text-xs text-rose-400">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={roomId.length !== 4}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded font-bold text-xs transition-all cursor-pointer ${
                roomId.length === 4 
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-zinc-950 shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 active:scale-[0.98]' 
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-transparent'
              }`}
            >
              <CornerDownLeft className="w-4 h-4" />
              <span>Join Room</span>
            </button>
          </div>
        </form>
      </div>

      {/* CLI commands snippet box */}
      <div className="w-full mt-6 bg-[#070708] border border-[#1e1e24]/40 rounded-lg p-4 font-mono text-[10.5px] text-zinc-500 space-y-1">
        <div className="text-zinc-600 font-bold mb-1 uppercase tracking-wider text-[9px]">Instructional Logs</div>
        <p><span className="text-zinc-700"># To share, enter a code above or create a new room</span></p>
        <p><span className="text-zinc-600">$</span> share create <span className="text-zinc-700"># creates a random instance</span></p>
        <p><span className="text-zinc-600">$</span> share connect &lt;id&gt; <span className="text-emerald-500/80"># joins room with key</span></p>
      </div>

      </div>
    </Layout>
  );
}
