import { io } from 'socket.io-client';
import { encrypt, decrypt } from '../utils/encryptionUtils';

let socket = null;
let channel = null;
let activeRoomId = null;
let eventCallback = null;
let presenceInterval = null;
let cleanupInterval = null;

// Unique ID for this browser tab session to distinguish it from other tabs
export const clientSessionId = Math.random().toString(36).substring(2, 8).toUpperCase();

// Local store to track open tabs in the same room when offline
const activeDevices = new Map();

function getDeviceName() {
  const userAgent = navigator.userAgent;
  let browser = 'Web Client';
  if (userAgent.includes('Firefox')) browser = 'Firefox';
  else if (userAgent.includes('Chrome')) browser = 'Chrome';
  else if (userAgent.includes('Safari')) browser = 'Safari';
  else if (userAgent.includes('Edge')) browser = 'Edge';

  const isMobile = /Mobi|Android|iPhone/i.test(userAgent);
  return `${browser} (${isMobile ? 'Mobile' : 'Desktop'}) - ${clientSessionId}`;
}

let encryptedDeviceNameCache = null;

async function getEncryptedDeviceName() {
  if (encryptedDeviceNameCache) return encryptedDeviceNameCache;
  try {
    encryptedDeviceNameCache = await encrypt(getDeviceName());
  } catch (e) {
    console.error('[SocketService] Failed to encrypt device name', e);
    encryptedDeviceNameCache = getDeviceName(); // fallback
  }
  return encryptedDeviceNameCache;
}

export const socketService = {
  /**
   * Connects to the room, setting up socket connection and BroadcastChannel fallback.
   * @param {string} roomId 
   * @param {function} onEvent - callback when room, files or items update
   */
  connectToRoom(roomId, onEvent) {
    activeRoomId = roomId;
    eventCallback = onEvent;
    
    // Clear state
    if (socket) {
      socket.off();
      socket.disconnect();
      socket = null;
    }
    activeDevices.clear();
    // Add ourselves to the active devices map
    activeDevices.set(clientSessionId, {
      userId: clientSessionId,
      name: getDeviceName(),
      lastSeen: Date.now()
    });

    let socketUrl = import.meta.env.VITE_SOCKET_URL;
    if (socketUrl.includes('localhost') && window.location.hostname !== 'localhost') {
      socketUrl = socketUrl.replace('localhost', window.location.hostname);
    }
    console.log(`[SocketService] Initializing. Server URL: ${socketUrl}`);

    // Create the Socket.io client instance
    socket = io(socketUrl, {
      autoConnect: true,
      reconnectionAttempts: 2,
      timeout: 3000,
    });

    // 1. Setup Socket listeners
    const handleConnect = async () => {
      console.log('[Socket] Connected to server.');
      const encryptedName = await getEncryptedDeviceName();
      socket.emit('room:join', { roomId, userId: clientSessionId, name: encryptedName });
      if (eventCallback) {
        eventCallback('connection_change', { status: 'Connected' });
      }
    };

    if (socket.connected) {
      handleConnect();
    }
    socket.on('connect', handleConnect);

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected from server.');
      if (eventCallback) {
        eventCallback('connection_change', { status: 'Disconnected' });
      }
    });

    socket.on('connect_error', () => {
      console.log('[Socket] Connection error. Operating in offline/broadcast fallback mode.');
      if (eventCallback) {
        eventCallback('connection_change', { status: 'Disconnected' });
      }
    });

    // Socket server responses
    socket.on('room:joined', (data) => {
      console.log('[Socket] Server event room:joined', data);
      if (eventCallback) eventCallback('room:joined', data);
    });

    socket.on('room:users', (users) => {
      console.log('[Socket] Server event room:users', users);
      if (eventCallback) eventCallback('room:users', users);
    });

    socket.on('file:created', (data) => {
      if (eventCallback) eventCallback('file:created', data);
    });

    socket.on('file:updated', (data) => {
      if (eventCallback) eventCallback('file:updated', data);
    });

    socket.on('folder:created', (data) => {
      if (eventCallback) eventCallback('folder:created', data);
    });

    socket.on('item:renamed', (data) => {
      if (eventCallback) eventCallback('item:renamed', data);
    });

    socket.on('item:deleted', (data) => {
      if (eventCallback) eventCallback('item:deleted', data);
    });

    socket.on('room:sync', (data) => {
      if (eventCallback) eventCallback('room:sync', data);
    });

    socket.on('file:typing-start', (data) => {
      if (eventCallback) eventCallback('file:typing-start', data);
    });

    socket.on('file:typing-stop', (data) => {
      if (eventCallback) eventCallback('file:typing-stop', data);
    });

    socket.on('room:typing-states', (data) => {
      if (eventCallback) eventCallback('room:typing-states', data);
    });

    // 2. Setup BroadcastChannel fallback (for tab-to-tab communication without backend)
    try {
      channel = new BroadcastChannel(`code-share-room-${roomId}`);
      channel.onmessage = async (event) => {
        const { senderId, type, data } = event.data;
        
        // Ignore messages sent by this tab
        if (senderId === clientSessionId) return;

        console.log(`[Broadcast] Received event "${type}" from ${senderId}`);

        if (type === 'device:ping') {
          // Update device presence
          const alreadyExists = activeDevices.has(senderId);
          const decryptedName = await decrypt(data.deviceName);
          activeDevices.set(senderId, {
            userId: senderId,
            name: decryptedName,
            lastSeen: Date.now()
          });

          if (!alreadyExists && !this.isConnected()) {
            this._notifyLocalUsers();
          }
        } else if (type === 'device:ping-request') {
          // Another tab is asking who is here. Answer back immediately.
          const encryptedName = await getEncryptedDeviceName();
          this._broadcastLocal('device:ping', { deviceName: encryptedName });
        } else {
          // Pass standard socket events to the UI
          if (eventCallback) {
            eventCallback(type, data);
          }
        }
      };
    } catch (e) {
      console.error('[BroadcastChannel] Initialization failed', e);
    }

    // 3. Start local active device loops
    // Request other tabs in the room to identify themselves
    this._broadcastLocal('device:ping-request', {});
    
    // Ping out our presence immediately
    (async () => {
      const encryptedName = await getEncryptedDeviceName();
      this._broadcastLocal('device:ping', { deviceName: encryptedName });
    })();

    // Periodically broadcast our presence
    presenceInterval = setInterval(async () => {
      const encryptedName = await getEncryptedDeviceName();
      this._broadcastLocal('device:ping', { deviceName: encryptedName });
    }, 4000);

    // Periodically prune inactive tabs (not seen in last 10 seconds)
    cleanupInterval = setInterval(() => {
      const threshold = Date.now() - 10000;
      let changed = false;
      
      for (const [id, device] of activeDevices.entries()) {
        if (id !== clientSessionId && device.lastSeen < threshold) {
          activeDevices.delete(id);
          changed = true;
        }
      }

      if (changed && !this.isConnected()) {
        this._notifyLocalUsers();
      }
    }, 5000);

    // Initial user lists in offline mode
    if (!this.isConnected()) {
      setTimeout(() => this._notifyLocalUsers(), 500);
    }
  },

  /**
   * Helper to check connection status.
   */
  isConnected() {
    return socket && socket.connected;
  },

  /**
   * Broadcasts to WebSocket if connected, and always broadcasts to standard BroadcastChannel.
   */
  _emit(type, data) {
    if (this.isConnected()) {
      socket.emit(type, data);
    }
    this._broadcastLocal(type, data);
  },

  _broadcastLocal(type, data) {
    if (channel) {
      channel.postMessage({
        senderId: clientSessionId,
        type,
        data
      });
    }
  },

  _notifyLocalUsers() {
    if (this.isConnected()) return;
    if (eventCallback) {
      const usersList = Array.from(activeDevices.values()).map(device => ({
        userId: device.userId,
        name: device.name
      }));
      eventCallback('room:users', usersList);
    }
  },

  /**
   * Action triggers
   */
  emitFileCreate(fileData) {
    this._emit('file:created', fileData);
  },

  emitFileUpdate(fileId, newBase64, size, updatedAt) {
    this._emit('file:updated', { fileId, newBase64, newSize: size, updatedAt });
  },

  emitFolderCreate(folderData) {
    this._emit('folder:created', folderData);
  },

  emitRename(itemId, newName, updatedAt) {
    this._emit('item:renamed', { itemId, newName, updatedAt });
  },

  emitDelete(itemId) {
    this._emit('item:deleted', { itemId });
  },

  emitSyncRequest(roomId) {
    this._emit('room:sync', { roomId, action: 'request' });
  },

  async emitTypingStart(fileId) {
    const encryptedName = await getEncryptedDeviceName();
    this._emit('file:typing-start', { fileId, userId: clientSessionId, name: encryptedName });
  },

  emitTypingStop(fileId) {
    this._emit('file:typing-stop', { fileId, userId: clientSessionId });
  },

  /**
   * Cleans up sockets and BroadcastChannel listeners.
   */
  disconnect() {
    console.log('[SocketService] Disconnecting room...');
    if (socket) {
      socket.off();
      socket.disconnect();
      socket = null;
    }
    if (channel) {
      channel.close();
      channel = null;
    }
    if (presenceInterval) {
      clearInterval(presenceInterval);
      presenceInterval = null;
    }
    if (cleanupInterval) {
      clearInterval(cleanupInterval);
      cleanupInterval = null;
    }
    activeRoomId = null;
    eventCallback = null;
  }
};
