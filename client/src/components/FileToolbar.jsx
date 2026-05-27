import React, { useRef } from 'react';
import { Upload, Search, X, FilePlus2 } from 'lucide-react';

export default function FileToolbar({ 
  onUpload, 
  onCreateFileClick,
  searchQuery, 
  setSearchQuery 
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onUpload(e.target.files);
      // Reset input value so same file can be uploaded again if needed
      e.target.value = '';
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#0c0c0e]/80 border border-[#1e1e24] p-3 rounded-lg backdrop-blur-sm">
      {/* File Operations */}
      <div className="flex items-center gap-2 w-full md:w-auto">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          multiple
        />
        
        <button
          onClick={triggerFileInput}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold text-xs font-mono transition-all cursor-pointer shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 active:scale-[0.98]"
        >
          <Upload className="w-4 h-4 text-zinc-950" />
          <span>Upload File</span>
        </button>

        <button
          onClick={onCreateFileClick}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded bg-[#18181b] border border-[#27272a] hover:border-zinc-500 hover:bg-[#202024] text-zinc-100 font-bold text-xs font-mono transition-all cursor-pointer active:scale-[0.98]"
        >
          <FilePlus2 className="w-4 h-4 text-emerald-400" />
          <span>Create File</span>
        </button>
      </div>

      {/* Live Search Filter */}
      <div className="relative flex-1 md:max-w-xs w-full">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="w-4 h-4 text-zinc-500" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search files..."
          className="w-full pl-9 pr-8 py-2 bg-[#121214] border border-[#222226] focus:border-zinc-500 rounded text-xs text-zinc-200 placeholder-zinc-500 font-mono transition-all focus:outline-none"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
