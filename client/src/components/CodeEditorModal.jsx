import React, { useEffect, useRef, useState } from 'react';
import { X, Code, FileText, AlignLeft, Loader, Copy, Check } from 'lucide-react';
import Editor from '@monaco-editor/react';
import { clientSessionId, socketService } from '../services/socketService';

const getEditorLanguage = (fileName) => {
  const extension = fileName.split('.').pop()?.toLowerCase() || '';
  switch (extension) {
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'html':
      return 'html';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'py':
      return 'python';
    case 'md':
      return 'markdown';
    case 'go':
      return 'go';
    case 'sh':
      return 'shell';
    case 'c':
    case 'cpp':
    case 'h':
      return 'cpp';
    case 'rs':
      return 'rust';
    case 'java':
      return 'java';
    case 'php':
      return 'php';
    case 'sql':
      return 'sql';
    case 'xml':
      return 'xml';
    case 'yml':
    case 'yaml':
      return 'yaml';
    default:
      return 'plaintext';
  }
};

export default function CodeEditorModal({ 
  isOpen, 
  onClose, 
  onChangeContent,
  item,
  typingUser
}) {
  const editorRef = useRef(null);
  const [initialValue, setInitialValue] = useState('');
  const [charCount, setCharCount] = useState(0);
  const [copied, setCopied] = useState(false);

  const isLocked = typingUser && typingUser.userId !== clientSessionId;
  const isTypingRef = useRef(false);
  const typingTimerRef = useRef(null);

  // Helper to decode base64 safely
  const decodeBase64 = (base64Str) => {
    if (!base64Str) return '';
    try {
      const base64Parts = base64Str.split(',');
      const rawBase64 = base64Parts.length > 1 ? base64Parts[1] : base64Parts[0];
      return decodeURIComponent(escape(atob(rawBase64)));
    } catch (err) {
      console.warn('First decode attempt failed, using fallback atob', err);
      try {
        const base64Parts = base64Str.split(',');
        const rawBase64 = base64Parts.length > 1 ? base64Parts[1] : base64Parts[0];
        return atob(rawBase64);
      } catch (err2) {
        return '// Error decoding file data. Content may be binary or corrupt.';
      }
    }
  };

  // Set the initial value on open
  useEffect(() => {
    if (isOpen && item) {
      const decoded = decodeBase64(item.base64);
      setInitialValue(decoded);
      setCharCount(decoded.length);
      setCopied(false);
      
      if (editorRef.current) {
        editorRef.current.setValue(decoded);
      }
    }
  }, [isOpen, item?.id]); // Reset only when opening/changing files

  // Handle live incoming sync updates from other nodes while open
  useEffect(() => {
    if (isOpen && item && editorRef.current) {
      const decoded = decodeBase64(item.base64);
      if (editorRef.current.getValue() !== decoded) {
        // Cache cursor position before applying value
        const selection = editorRef.current.getSelection();
        editorRef.current.setValue(decoded);
        // Restore cursor position
        if (selection) {
          editorRef.current.setSelection(selection);
        }
        setCharCount(decoded.length);
      }
    }
  }, [item?.base64]); // Trigger on external socket content updates

  if (!isOpen || !item) return null;

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    
    // Listen to changes to update character count and bubble up real-time typing events
    editor.onDidChangeModelContent(() => {
      const currentVal = editor.getValue();
      setCharCount(currentVal.length);
      if (onChangeContent) {
        onChangeContent(currentVal);
      }

      // Typing Lock / Indicator Control
      if (!isLocked) {
        if (!isTypingRef.current) {
          isTypingRef.current = true;
          socketService.emitTypingStart(item.id);
        }

        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => {
          if (isTypingRef.current) {
            socketService.emitTypingStop(item.id);
            isTypingRef.current = false;
          }
        }, 2000);
      }
    });
  };

  const handleFormat = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.action.formatDocument').run();
    }
  };

  const handleCopy = async () => {
    if (!editorRef.current) return;
    try {
      const textValue = editorRef.current.getValue();
      await navigator.clipboard.writeText(textValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy file content to clipboard', err);
    }
  };

  const handleClose = () => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (isTypingRef.current) {
      socketService.emitTypingStop(item.id);
      isTypingRef.current = false;
    }
    if (editorRef.current && onChangeContent && !isLocked) {
      onChangeContent(editorRef.current.getValue(), true);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0c0c0e] border border-[#1e1e24] rounded-lg w-full max-w-5xl h-[85vh] overflow-hidden flex flex-col shadow-2xl shadow-black/90 animate-in fade-in zoom-in-95 duration-150 font-mono">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1e1e24] bg-[#0f0f12] flex-shrink-0">
          <div className="flex items-center gap-2.5 truncate">
            <Code className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="text-xs font-bold text-zinc-200 truncate uppercase tracking-wider">
              VS-Console Editor: <span className="text-emerald-400 select-all normal-case">{item.name}</span>
            </span>
          </div>
          <button 
            onClick={handleClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Lock warning banner */}
        {isLocked && (
          <div className="bg-amber-500/10 border-b border-[#1e1e24] px-5 py-2 flex items-center gap-2 text-amber-400 font-mono text-xs flex-shrink-0 animate-in fade-in slide-in-from-top-1 duration-150">
            <Loader className="w-3.5 h-3.5 animate-spin text-amber-400 flex-shrink-0" />
            <span>Editor locked. <strong>{typingUser.name.split(' - ')[0]}</strong> is currently editing this file.</span>
          </div>
        )}

        {/* Monaco Editor Container */}
        <div className="flex-1 bg-[#1e1e1e] relative overflow-hidden">
          <Editor
            height="100%"
            language={getEditorLanguage(item.name)}
            theme="vs-dark"
            defaultValue={initialValue}
            onMount={handleEditorDidMount}
            loading={
              <div className="absolute inset-0 bg-[#0c0c0e] flex flex-col items-center justify-center gap-3 text-xs text-zinc-500 font-mono">
                <Loader className="w-6 h-6 animate-spin text-emerald-400" />
                <span>Spinning up Monaco Editor core engine...</span>
              </div>
            }
            options={{
              fontSize: 13,
              fontFamily: 'monospace',
              minimap: { enabled: false },
              scrollbar: {
                verticalScrollbarSize: 8,
                horizontalScrollbarSize: 8,
              },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              folding: true,             // Enable Code Folding
              showFoldingControls: 'always',
              formatOnPaste: true,       // Format on paste
              formatOnType: true,        // Format on type
              automaticLayout: true,
              tabSize: 2,
              insertSpaces: true,
              readOnly: isLocked
            }}
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-[#1e1e24] bg-[#0f0f12] flex-shrink-0">
          <div className="text-[10px] text-zinc-500 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-zinc-600" />
            <span>Size: {charCount} characters</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleFormat}
              disabled={isLocked}
              className="px-4 py-2 border border-[#222226] disabled:opacity-40 disabled:hover:border-[#222226] disabled:hover:bg-transparent hover:border-zinc-600 hover:bg-[#18181b] text-zinc-300 hover:text-white rounded text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
              title="Format Document"
            >
              <AlignLeft className="w-3.5 h-3.5 text-zinc-500" />
              <span>Format</span>
            </button>

            <button
              onClick={handleCopy}
              className="px-4 py-2 border border-[#222226] hover:border-zinc-600 hover:bg-[#18181b] text-zinc-300 hover:text-white rounded text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              title="Copy Code to Clipboard"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Copy</span>
                </>
              )}
            </button>
            
            <button
              onClick={handleClose}
              className="px-4.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 rounded text-xs font-bold transition-all cursor-pointer hover:shadow-lg hover:shadow-emerald-500/10 active:scale-[0.98]"
            >
              Close Editor
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
