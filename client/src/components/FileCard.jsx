import React, { useState, useEffect, useRef } from 'react';
import { MoreVertical, Trash2, Edit3, Download, Calendar, HardDrive, Code } from 'lucide-react';
import { getFileIcon, formatBytes, formatDate, isCodeFile } from '../utils/formatUtils';

export default function FileCard({ 
  item, 
  onRename, 
  onDelete, 
  onDownload,
  onEdit,
  typingUser
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  
  const IconComponent = getFileIcon('file', item.mimeType, item.name);
  const isEditable = isCodeFile(item.name, item.mimeType);

  // Toggle contextual menu
  const handleMenuToggle = (e) => {
    e.stopPropagation();
    setMenuOpen(!menuOpen);
  };

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  const handleCardDoubleClick = () => {
    if (isEditable && onEdit) {
      onEdit(item);
    } else {
      onDownload(item);
    }
  };

  const handleAction = (actionFn, e) => {
    e.stopPropagation();
    setMenuOpen(false);
    actionFn(item);
  };

  return (
    <div 
      onDoubleClick={handleCardDoubleClick}
      className="relative group bg-[#0c0c0e] hover:bg-[#121214] border border-[#1e1e24] hover:border-zinc-700 rounded-lg p-4 transition-all duration-200 cursor-pointer select-none flex flex-col justify-between h-[140px]"
    >
      {/* Top Section: Icon, Name and Actions Menu */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 truncate flex-1">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 flex-shrink-0">
            <IconComponent className="w-5 h-5" />
          </div>
          
          <div className="truncate flex-grow">
            <h4 
              title={item.name} 
              className="text-xs font-bold font-mono text-zinc-100 hover:text-white truncate"
            >
              {item.name}
            </h4>
            {typingUser ? (
              <span className="text-[10px] text-amber-400 font-mono block animate-pulse">
                ✏️ editing: {typingUser.name.split(' - ')[0]}
              </span>
            ) : (
              <span className="text-[10px] text-zinc-500 font-mono block">
                {item.mimeType ? item.mimeType.split('/')[1] : 'file'}
              </span>
            )}
          </div>
        </div>

        {/* Action Dropdown Menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={handleMenuToggle}
            className="p-1 rounded text-zinc-500 hover:text-zinc-300 hover:bg-[#18181b] border border-transparent hover:border-[#222226] transition-colors cursor-pointer"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1 w-36 bg-[#09090b] border border-[#1e1e24] rounded shadow-lg shadow-black/80 py-1 z-30 text-xs font-mono animate-in fade-in duration-100">
              {isEditable && onEdit && (
                <button
                  onClick={(e) => handleAction(onEdit, e)}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#141416] text-zinc-300 hover:text-white flex items-center gap-2 cursor-pointer"
                >
                  <Code className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Edit Code</span>
                </button>
              )}
              
              <button
                onClick={(e) => handleAction(onDownload, e)}
                className="w-full text-left px-3 py-1.5 hover:bg-[#141416] text-zinc-300 hover:text-white flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-zinc-500" />
                <span>Download</span>
              </button>
              
              <button
                onClick={(e) => handleAction(onRename, e)}
                className="w-full text-left px-3 py-1.5 hover:bg-[#141416] text-zinc-300 hover:text-white flex items-center gap-2 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-zinc-500" />
                <span>Rename</span>
              </button>
              
              <div className="border-t border-[#1e1e24] my-1"></div>
              
              <button
                onClick={(e) => handleAction(onDelete, e)}
                className="w-full text-left px-3 py-1.5 hover:bg-rose-950/20 hover:text-rose-400 text-rose-500 flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Section: Size and Timestamp metadata */}
      <div className="flex items-center justify-between text-[9px] text-zinc-500 pt-2 border-t border-[#1e1e24]/40 font-mono mt-2">
        <span className="flex items-center gap-1">
          <HardDrive className="w-3 h-3 text-zinc-600" />
          {formatBytes(item.size)}
        </span>
        <span className="flex items-center gap-1" title={formatDate(item.createdAt)}>
          <Calendar className="w-3 h-3 text-zinc-600" />
          {item.createdAt ? formatDate(item.createdAt).split(',')[0] : '--'}
        </span>
      </div>
    </div>
  );
}
