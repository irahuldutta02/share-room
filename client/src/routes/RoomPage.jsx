import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { 
  AlertTriangle, 
  Trash2, 
  UploadCloud, 
  AlertCircle, 
  CheckCircle,
  Loader
} from 'lucide-react';

import Layout from '../components/Layout';
import RoomHeader from '../components/RoomHeader';
import FileToolbar from '../components/FileToolbar';
import FileGrid from '../components/FileGrid';
import EmptyState from '../components/EmptyState';
import RenameModal from '../components/RenameModal';
import CodeEditorModal from '../components/CodeEditorModal';
import CreateFileModal from '../components/CreateFileModal';
import InvalidRoomPage from './InvalidRoomPage';

import { isValidRoomId } from '../utils/roomUtils';
import { fileToBase64, downloadFile } from '../services/fileService';
import { socketService, clientSessionId } from '../services/socketService';
import { encrypt, decrypt } from '../utils/encryptionUtils';

export default function RoomPage() {
  const { roomId } = useParams();

  // Validate roomId format first
  const isValidRoom = isValidRoomId(roomId);

  if (!isValidRoom) {
    return (
      <Layout>
        <InvalidRoomPage />
      </Layout>
    );
  }

  // App States (Items kept in-memory only, no localStorage)
  const [items, setItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('Disconnected');
  const [users, setUsers] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Typing lock presence states
  const [typingUsers, setTypingUsers] = useState({});
  const typingUsersRef = useRef({});

  useEffect(() => {
    typingUsersRef.current = typingUsers;
  }, [typingUsers]);

  // Keep ref of items for safe async access in callbacks
  const itemsRef = useRef([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Modals Controller States
  const [renameTargetItem, setRenameTargetItem] = useState(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);
  const [editTargetItem, setEditTargetItem] = useState(null);
  const [isCreateFileModalOpen, setIsCreateFileModalOpen] = useState(false);

  // Custom alert state
  const [alert, setAlert] = useState(null);
  const alertTimeoutRef = useRef(null);
  const emitTimeoutRef = useRef(null);

  const displayAlert = (message, type = 'error') => {
    if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
    setAlert({ message, type });
    alertTimeoutRef.current = setTimeout(() => {
      setAlert(null);
    }, 4500);
  };

  // Initialize room connections and hooks
  useEffect(() => {
    // Start with empty in-memory list (no localStorage reading)
    setItems([]);

    // Connect to Socket / BroadcastChannel
    socketService.connectToRoom(roomId, async (type, data) => {
      switch (type) {
        case 'connection_change':
          setConnectionStatus(data.status);
          if (data.status === 'Connected') {
            socketService.emitSyncRequest(roomId);
          }
          break;

        case 'room:users':
          try {
            const decryptedUsers = await Promise.all(
              data.map(async (u) => ({
                ...u,
                name: await decrypt(u.name)
              }))
            );
            setUsers(decryptedUsers);
          } catch (e) {
            console.error('Failed to decrypt users list', e);
            setUsers(data);
          }
          break;
 
        case 'file:created':
          try {
            const decryptedFile = {
              ...data,
              name: await decrypt(data.name),
              mimeType: await decrypt(data.mimeType),
              base64: await decrypt(data.base64),
              size: Number(await decrypt(data.size)) || 0,
              createdAt: await decrypt(data.createdAt) || new Date().toISOString(),
              updatedAt: await decrypt(data.updatedAt) || new Date().toISOString()
            };
            setItems(prev => {
              if (prev.some(item => item.id === decryptedFile.id)) return prev;
              const exists = prev.some(
                item => item.name.toLowerCase() === decryptedFile.name.toLowerCase()
              );
              if (exists) {
                console.warn(`[Sync] Skipped duplicate file name: ${decryptedFile.name}`);
                return prev;
              }
              return [...prev, decryptedFile];
            });
          } catch (e) {
            console.error('Decryption failed for created file', e);
          }
          break;
 
        case 'room:typing-states':
          try {
            const decryptedStates = {};
            for (const [fileId, typer] of Object.entries(data)) {
              decryptedStates[fileId] = {
                userId: typer.userId,
                name: await decrypt(typer.name)
              };
            }
            setTypingUsers(decryptedStates);
          } catch (e) {
            console.error('Failed to decrypt typing states', e);
            setTypingUsers(data);
          }
          break;
 
        case 'file:typing-start':
          try {
            const decryptedName = await decrypt(data.name);
            setTypingUsers(prev => ({
              ...prev,
              [data.fileId]: { userId: data.userId, name: decryptedName }
            }));
          } catch (e) {
            console.error('Failed to decrypt typing start name', e);
            setTypingUsers(prev => ({
              ...prev,
              [data.fileId]: { userId: data.userId, name: data.name }
            }));
          }
          break;

        case 'file:typing-stop':
          setTypingUsers(prev => {
            const next = { ...prev };
            delete next[data.fileId];
            return next;
          });
          break;

        case 'file:updated':
          // While typing, other devices should not overwrite my local file
          if (typingUsersRef.current[data.fileId]?.userId === clientSessionId) {
            console.log('[Sync] Ignored incoming file update because we are actively editing.');
            break;
          }
          try {
            const decryptedBase64 = await decrypt(data.newBase64);
            const decryptedSize = data.newSize ? Number(await decrypt(data.newSize)) : null;
            const decryptedUpdatedAt = data.updatedAt ? await decrypt(data.updatedAt) : new Date().toISOString();
            
            setItems(prev => {
              return prev.map(item => {
                if (item.id === data.fileId) {
                  setEditTargetItem(curr => {
                    if (curr && curr.id === data.fileId) {
                      return { 
                        ...curr, 
                        base64: decryptedBase64,
                        size: decryptedSize !== null ? decryptedSize : curr.size,
                        updatedAt: decryptedUpdatedAt
                      };
                    }
                    return curr;
                  });
                  
                  return {
                    ...item,
                    base64: decryptedBase64,
                    size: decryptedSize !== null ? decryptedSize : item.size,
                    updatedAt: decryptedUpdatedAt
                  };
                }
                return item;
              });
            });
          } catch (e) {
            console.error('Decryption failed for updated file', e);
          }
          break;

        case 'item:renamed':
          try {
            const decryptedName = await decrypt(data.newName);
            const decryptedUpdatedAt = data.updatedAt ? await decrypt(data.updatedAt) : new Date().toISOString();
            setItems(prev => {
              return prev.map(item => {
                if (item.id === data.itemId) {
                  setEditTargetItem(curr => {
                    if (curr && curr.id === data.itemId) {
                      return { ...curr, name: decryptedName, updatedAt: decryptedUpdatedAt };
                    }
                    return curr;
                  });

                  return { 
                    ...item, 
                    name: decryptedName, 
                    updatedAt: decryptedUpdatedAt
                  };
                }
                return item;
              });
            });
          } catch (e) {
            console.error('Decryption failed for renamed item', e);
          }
          break;

        case 'item:deleted':
          setItems(prev => {
            // If deleted item matches currently open edit item, close editor
            setEditTargetItem(curr => {
              if (curr && curr.id === data.itemId) {
                displayAlert(`The file you were editing was deleted by another node.`, 'info');
                return null;
              }
              return curr;
            });

            return prev.filter(item => item.id !== data.itemId);
          });
          break;

        case 'room:sync':
          // Remote peer requesting sync
          if (data.action === 'request') {
            try {
              const currentItems = itemsRef.current;
              const encryptedItems = await Promise.all(currentItems.map(async (item) => ({
                ...item,
                name: await encrypt(item.name),
                mimeType: await encrypt(item.mimeType),
                base64: await encrypt(item.base64),
                size: await encrypt(String(item.size)),
                createdAt: await encrypt(item.createdAt),
                updatedAt: await encrypt(item.updatedAt)
              })));
              socketService._emit('room:sync', { 
                action: 'response', 
                items: encryptedItems 
              });
            } catch (e) {
              console.error('Failed to encrypt items for sync response', e);
            }
          } 
          // Remote peer responding to our sync request
          else if (data.action === 'response' && data.items) {
            try {
              const decryptedItems = await Promise.all(data.items.map(async (item) => ({
                ...item,
                name: await decrypt(item.name),
                mimeType: await decrypt(item.mimeType),
                base64: await decrypt(item.base64),
                size: Number(await decrypt(item.size)) || 0,
                createdAt: await decrypt(item.createdAt) || new Date().toISOString(),
                updatedAt: await decrypt(item.updatedAt) || new Date().toISOString()
              })));
              setItems(prev => {
                const localMap = new Map(prev.map(i => [i.id, i]));
                decryptedItems.forEach(remoteItem => {
                  if (!localMap.has(remoteItem.id)) {
                    localMap.set(remoteItem.id, remoteItem);
                  }
                });
                return Array.from(localMap.values());
              });
            } catch (e) {
              console.error('Decryption failed for sync response', e);
            }
          }
          break;

        default:
          break;
      }
    });

    // Request initial sync from existing active room tabs
    socketService.emitSyncRequest(roomId);

    return () => {
      socketService.disconnect();
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
      if (emitTimeoutRef.current) clearTimeout(emitTimeoutRef.current);
    };
  }, [roomId]);

  // Drag and Drop Listeners
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleUploadFiles(e.dataTransfer.files);
    }
  };

  // File Upload Processor
  const handleUploadFiles = async (fileList) => {
    setUploading(true);
    let successCount = 0;

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];

      // Validate name duplicate
      const isDuplicate = items.some(
        item => item.name.toLowerCase() === file.name.toLowerCase()
      );

      if (isDuplicate) {
        displayAlert(`A file named "${file.name}" already exists in this room.`, 'error');
        continue;
      }

      // Max file limit for local socket transport (e.g. 5.5MB)
      if (file.size > 5.5 * 1024 * 1024) {
        displayAlert(`"${file.name}" exceeds sharing limit of 5.5MB.`, 'error');
        continue;
      }

      try {
        const base64String = await fileToBase64(file);
        
        const newFile = {
          id: `file_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
          roomId,
          parentId: null,
          type: 'file',
          name: file.name,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          base64: base64String,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        // Update items state
        setItems(prev => [...prev, newFile]);

        // Encrypt and emit to socket/broadcast channel
        (async () => {
          try {
            const encryptedFile = {
              ...newFile,
              name: await encrypt(newFile.name),
              mimeType: await encrypt(newFile.mimeType),
              base64: await encrypt(newFile.base64),
              size: await encrypt(String(newFile.size)),
              createdAt: await encrypt(newFile.createdAt),
              updatedAt: await encrypt(newFile.updatedAt)
            };
            socketService.emitFileCreate(encryptedFile);
          } catch (e) {
            console.error('Failed to encrypt file for upload', e);
          }
        })();
        successCount++;
      } catch (err) {
        console.error('File conversion failed', err);
        displayAlert(`Failed to process file "${file.name}".`, 'error');
      }
    }

    setUploading(false);
    if (successCount > 0) {
      displayAlert(`Successfully uploaded ${successCount} file(s).`, 'success');
    }
  };

  // Create Code File Creator
  const handleCreateFile = (fileName) => {
    const fileExtension = fileName.split('.').pop()?.toLowerCase() || '';
    let mimeType = 'text/plain';

    if (fileExtension === 'js' || fileExtension === 'jsx') mimeType = 'application/javascript';
    else if (fileExtension === 'ts' || fileExtension === 'tsx') mimeType = 'application/typescript';
    else if (fileExtension === 'json') mimeType = 'application/json';
    else if (fileExtension === 'html') mimeType = 'text/html';
    else if (fileExtension === 'css') mimeType = 'text/css';

    const newFile = {
      id: `file_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
      roomId,
      parentId: null,
      type: 'file',
      name: fileName,
      size: 0,
      mimeType: mimeType,
      base64: '', // starts empty
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Save to state
    setItems(prev => [...prev, newFile]);

    // Encrypt and emit to socket
    (async () => {
      try {
        const encryptedFile = {
          ...newFile,
          name: await encrypt(newFile.name),
          mimeType: await encrypt(newFile.mimeType),
          base64: await encrypt(newFile.base64),
          size: await encrypt(String(newFile.size)),
          createdAt: await encrypt(newFile.createdAt),
          updatedAt: await encrypt(newFile.updatedAt)
        };
        socketService.emitFileCreate(encryptedFile);
      } catch (e) {
        console.error('Failed to encrypt file for creation', e);
      }
    })();

    // Open file in editor immediately
    setTimeout(() => {
      setEditTargetItem(newFile);
    }, 100);

    displayAlert(`File "${fileName}" created.`, 'success');
  };

  // Rename Item
  const handleRenameItem = (itemId, newName) => {
    const nextUpdatedAt = new Date().toISOString();
    setItems(prev => {
      return prev.map(item => {
        if (item.id === itemId) {
          return {
            ...item,
            name: newName,
            updatedAt: nextUpdatedAt
          };
        }
        return item;
      });
    });

    (async () => {
      try {
        const encryptedName = await encrypt(newName);
        const encryptedUpdatedAt = await encrypt(nextUpdatedAt);
        socketService.emitRename(itemId, encryptedName, encryptedUpdatedAt);
      } catch (e) {
        console.error('Failed to encrypt new name for rename', e);
      }
    })();
    displayAlert('File renamed successfully.', 'success');
  };

  // Handle live content changes as they are typed (Real-time collaboration)
  const handleLiveContentEdit = (fileId, textValue, immediate = false) => {
    const update = () => {
      let base64DataUrl = '';
      try {
        const base64String = btoa(unescape(encodeURIComponent(textValue)));
        const mime = editTargetItem?.mimeType || 'text/plain';
        base64DataUrl = textValue === '' ? '' : `data:${mime};base64,${base64String}`;
      } catch (e) {
        console.error('Encoding error in live edit', e);
        return;
      }

      // Update items in local state
      setItems(prev => {
        return prev.map(item => {
          if (item.id === fileId) {
            return {
              ...item,
              base64: base64DataUrl,
              size: textValue.length,
              updatedAt: new Date().toISOString()
            };
          }
          return item;
        });
      });

      (async () => {
        try {
          const encBase64 = await encrypt(base64DataUrl);
          const encSize = await encrypt(String(textValue.length));
          const encUpdatedAt = await encrypt(new Date().toISOString());
          socketService.emitFileUpdate(fileId, encBase64, encSize, encUpdatedAt);
        } catch (e) {
          console.error('Failed to encrypt file content for update', e);
        }
      })();
    };

    if (emitTimeoutRef.current) clearTimeout(emitTimeoutRef.current);

    if (immediate) {
      update();
    } else {
      emitTimeoutRef.current = setTimeout(update, 300);
    }
  };

  // Delete Item
  const handleDeleteConfirm = () => {
    if (!deleteConfirmItem) return;

    const itemId = deleteConfirmItem.id;
    const itemName = deleteConfirmItem.name;

    setItems(prev => prev.filter(item => item.id !== itemId));

    socketService.emitDelete(itemId);
    displayAlert(`"${itemName}" deleted.`, 'info');
    setDeleteConfirmItem(null);
  };

  // Download File trigger
  const handleDownloadFile = (fileItem) => {
    if (fileItem.base64) {
      downloadFile(fileItem.base64, fileItem.name, fileItem.mimeType);
    } else {
      displayAlert('Unable to download: file contents empty.', 'error');
    }
  };

  // Filter items in current view by search query
  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Sort files according to creation date time (newest first)
  const sortedItems = [...filteredItems].sort((a, b) => 
    new Date(b.createdAt) - new Date(a.createdAt)
  );

  const existingNamesInRoom = items.map(item => item.name);

  return (
    <Layout>
      {/* Root viewport drag listener wrapper */}
      <div 
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className="flex-1 flex flex-col gap-5 relative focus:outline-none"
      >
        
        {/* Floating notifications / Alerts banner */}
        {alert && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 rounded-lg border shadow-xl animate-in fade-in slide-in-from-top-4 duration-200 font-mono text-xs max-w-sm sm:max-w-md">
            {alert.type === 'error' && (
              <div className="bg-rose-500/10 border-rose-500/20 text-rose-400 flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{alert.message}</span>
              </div>
            )}
            {alert.type === 'success' && (
              <div className="bg-emerald-500/10 border-emerald-500/20 text-emerald-400 flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{alert.message}</span>
              </div>
            )}
            {alert.type === 'info' && (
              <div className="bg-zinc-800 border-zinc-700 text-zinc-300 flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{alert.message}</span>
              </div>
            )}
          </div>
        )}

        {/* Drag and Drop fullscreen overlays */}
        {dragActive && (
          <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-md z-50 flex flex-col items-center justify-center border-4 border-dashed border-emerald-500/30 m-4 rounded-xl pointer-events-none animate-in fade-in duration-200">
            <UploadCloud className="w-16 h-16 text-emerald-400 animate-bounce mb-4" />
            <h2 className="text-xl font-bold font-mono text-zinc-100 uppercase tracking-widest">
              Drop Files to Upload
            </h2>
            <p className="text-xs text-zinc-500 font-sans mt-2">
              Files will be shared instantly in this room.
            </p>
          </div>
        )}

        {/* Room Header Info */}
        <RoomHeader 
          roomId={roomId} 
          connectionStatus={connectionStatus} 
          users={users} 
        />

        {/* Search & Toolbar Controls */}
        <div className="space-y-3">
          <FileToolbar 
            onUpload={handleUploadFiles}
            onCreateFileClick={() => setIsCreateFileModalOpen(true)}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />
        </div>

        {/* Uploading progress spinner banner */}
        {uploading && (
          <div className="flex items-center gap-2.5 px-4 py-2 border border-[#1e1e24] bg-[#0c0c0e]/50 rounded-md font-mono text-xs text-zinc-400">
            <Loader className="w-4 h-4 animate-spin text-emerald-400" />
            <span>Encrypting and uploading files as base64 chunk nodes...</span>
          </div>
        )}

        {/* Files Content grid view */}
        <div className="flex-1">
          {sortedItems.length === 0 ? (
            <EmptyState 
              isSearching={searchQuery.length > 0} 
              onUploadClick={() => document.querySelector('input[type="file"]')?.click()} 
            />
          ) : (
            <FileGrid 
              items={sortedItems}
              onRename={(item) => setRenameTargetItem(item)}
              onDelete={(item) => setDeleteConfirmItem(item)}
              onDownload={handleDownloadFile}
              onEdit={(item) => setEditTargetItem(item)}
              typingUsers={typingUsers}
            />
          )}
        </div>

      </div>

      {/* MODALS RENDER SECTION */}

      {/* Create Code File Dialog */}
      <CreateFileModal
        isOpen={isCreateFileModalOpen}
        onClose={() => setIsCreateFileModalOpen(false)}
        onCreate={handleCreateFile}
        existingNames={existingNamesInRoom}
      />

      {/* Rename File Dialog */}
      <RenameModal
        isOpen={!!renameTargetItem}
        onClose={() => setRenameTargetItem(null)}
        onRename={handleRenameItem}
        item={renameTargetItem}
        existingNames={existingNamesInRoom}
      />

      {/* Live Editor Dialog */}
      <CodeEditorModal
        isOpen={!!editTargetItem}
        onClose={() => setEditTargetItem(null)}
        onChangeContent={(text) => handleLiveContentEdit(editTargetItem.id, text)}
        item={editTargetItem}
        typingUser={editTargetItem ? typingUsers[editTargetItem.id] : null}
      />

      {/* Delete Item Confirmation Dialog Modal */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c0c0e] border border-[#1e1e24] rounded-lg w-full max-w-sm overflow-hidden shadow-2xl shadow-black/80 animate-in fade-in zoom-in-95 duration-150 font-mono">
            <div className="px-5 py-4 border-b border-[#1e1e24] bg-[#0f0f12] flex items-center gap-2 text-rose-500">
              <Trash2 className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Confirm Deletion</span>
            </div>
            
            <div className="p-5">
              <p className="text-xs text-zinc-300 leading-relaxed">
                Are you sure you want to delete <strong className="text-zinc-100 font-bold">"{deleteConfirmItem.name}"</strong>? This will remove the file from all active sync nodes.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1e1e24] bg-[#0f0f12]">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="px-3.5 py-1.5 border border-[#222226] hover:border-zinc-700 bg-transparent text-zinc-400 hover:text-zinc-200 rounded text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold transition-all cursor-pointer shadow-lg shadow-rose-600/10 active:scale-[0.98]"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </Layout>
  );
}
