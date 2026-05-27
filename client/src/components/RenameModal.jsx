import React, { useState, useEffect, useRef } from 'react';
import { X, Edit3, AlertCircle } from 'lucide-react';

export default function RenameModal({ 
  isOpen, 
  onClose, 
  onRename, 
  item, 
  existingNames = [] 
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen && item) {
      setName(item.name);
      setError('');

      // Focus and highlight only the filename base (excluding extension if file)
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          const dotIndex = item.name.lastIndexOf('.');
          if (item.type === 'file' && dotIndex > 0) {
            inputRef.current.setSelectionRange(0, dotIndex);
          } else {
            inputRef.current.select();
          }
        }
      }, 50);
    }
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError('Name cannot be empty.');
      return;
    }

    if (trimmedName === item.name) {
      onClose(); // No change made
      return;
    }

    // Existing names excluding current item name
    const conflictingNames = existingNames.filter(
      existingName => existingName.toLowerCase() !== item.name.toLowerCase()
    );

    if (conflictingNames.some(extName => extName.toLowerCase() === trimmedName.toLowerCase())) {
      setError(`An item named "${trimmedName}" already exists in this folder.`);
      return;
    }

    onRename(item.id, trimmedName);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0c0c0e] border border-[#1e1e24] rounded-lg w-full max-w-md overflow-hidden shadow-2xl shadow-black/80 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e24] bg-[#0f0f12]">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold font-mono text-zinc-100 uppercase tracking-wider">
              Rename {item.type === 'folder' ? 'Directory' : 'File'}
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
                New Name
              </label>
              <input
                type="text"
                ref={inputRef}
                placeholder="Enter new name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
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
              Confirm Rename
            </button>
          </div>
        </form>
        
      </div>
    </div>
  );
}
