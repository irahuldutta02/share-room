import React, { useState, useEffect } from 'react';
import { X, FilePlus2, AlertCircle } from 'lucide-react';

const ALLOWED_EXTENSIONS = [
  'txt', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 
  'py', 'go', 'sh', 'md', 'yml', 'yaml', 'c', 'cpp', 
  'h', 'java', 'rs', 'php', 'sql', 'xml', 'conf', 'ini'
];

export default function CreateFileModal({ 
  isOpen, 
  onClose, 
  onCreate, 
  existingNames = [] 
}) {
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFileName('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = fileName.trim();

    if (!trimmedName) {
      setError('File name cannot be empty.');
      return;
    }

    // Check if filename has an extension
    const dotIndex = trimmedName.lastIndexOf('.');
    if (dotIndex === -1 || dotIndex === trimmedName.length - 1) {
      setError('File name must include a valid extension (e.g., index.html, notes.txt).');
      return;
    }

    const extension = trimmedName.substring(dotIndex + 1).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setError(`Invalid file extension. Allowed types are: ${ALLOWED_EXTENSIONS.slice(0, 8).join(', ')}, etc.`);
      return;
    }

    if (existingNames.some(name => name.toLowerCase() === trimmedName.toLowerCase())) {
      setError(`A file named "${trimmedName}" already exists in this room.`);
      return;
    }

    onCreate(trimmedName);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0c0c0e] border border-[#1e1e24] rounded-lg w-full max-w-md overflow-hidden shadow-2xl shadow-black/80 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e24] bg-[#0f0f12]">
          <div className="flex items-center gap-2">
            <FilePlus2 className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold font-mono text-zinc-100 uppercase tracking-wider">
              Create Code File
            </span>
          </div>
          <button 
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 font-mono">
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5 font-bold">
                File Name with Extension
              </label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. index.html, script.js"
                value={fileName}
                onChange={(e) => {
                  setFileName(e.target.value);
                  setError('');
                }}
                className={`w-full bg-[#121214] border ${
                  error ? 'border-rose-500/50 focus:border-rose-500' : 'border-[#222226] focus:border-zinc-500'
                } rounded px-3 py-2 text-xs text-zinc-200 focus:outline-none transition-all`}
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-2 p-2.5 rounded bg-rose-500/5 border border-rose-500/10 text-[11px] text-rose-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            <div className="text-[10px] text-zinc-500 leading-relaxed bg-[#060608] p-2.5 rounded border border-[#1e1e24]/40">
              <span className="font-bold text-zinc-400 block mb-1">Supported Code Extensions:</span>
              <span>html, css, js, jsx, ts, tsx, json, py, md, txt, sh, go, rs, sql, xml, yml, etc.</span>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#222226] hover:border-zinc-700 bg-transparent text-zinc-400 hover:text-zinc-200 rounded text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 rounded text-xs font-bold transition-all cursor-pointer hover:shadow-lg hover:shadow-emerald-500/10 active:scale-[0.98]"
            >
              Create File
            </button>
          </div>
        </form>
        
      </div>
    </div>
  );
}
