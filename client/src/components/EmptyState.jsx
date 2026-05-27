import React from 'react';
import { UploadCloud, FolderOpen, SearchCode } from 'lucide-react';

export default function EmptyState({ isSearching, onUploadClick }) {
  if (isSearching) {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-[#222226] rounded-xl p-12 text-center bg-[#0c0c0e]/30">
        <div className="w-12 h-12 rounded-lg bg-zinc-900 border border-[#27272a] flex items-center justify-center mb-4">
          <SearchCode className="w-6 h-6 text-zinc-500" />
        </div>
        <h3 className="text-sm font-bold text-zinc-300 font-mono mb-1">No matches found</h3>
        <p className="text-xs text-zinc-500 max-w-xs font-sans">
          Your search query did not match any file or folder names in this path.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center border-2 border-dashed border-[#222226] hover:border-zinc-800 rounded-xl p-12 text-center bg-[#0c0c0e]/10 transition-colors group">
      <div className="w-12 h-12 rounded-lg bg-zinc-900 border border-[#27272a] group-hover:border-zinc-700 flex items-center justify-center mb-4 transition-colors">
        <UploadCloud className="w-6 h-6 text-emerald-500 animate-pulse" />
      </div>
      <h3 className="text-sm font-bold text-zinc-200 font-mono mb-1">This directory is empty</h3>
      <p className="text-xs text-zinc-500 max-w-xs font-sans mb-5 leading-relaxed">
        Drag & drop files directly onto this window or click below to upload.
      </p>
      <button
        onClick={onUploadClick}
        className="px-4 py-2 bg-[#141416] border border-[#222226] hover:border-zinc-600 hover:bg-[#1c1c1f] text-zinc-300 hover:text-white rounded text-xs font-bold font-mono transition-all cursor-pointer"
      >
        Select Files
      </button>
    </div>
  );
}
