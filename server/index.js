import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
const PORT = 4000;

// Enable CORS for Express endpoints
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST']
}));

// Add a basic health endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'share://room relay server is healthy.' });
});

// Add connections diagnostics endpoint
app.get('/active-connections', (req, res) => {
  const connections = [];
  for (const [sid, client] of activeConnections.entries()) {
    connections.push({ socketId: sid, ...client });
  }
  res.json(connections);
});

const httpServer = createServer(app);

// Initialize Socket.io with permissive CORS for cross-device development
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  maxHttpBufferSize: 50 * 1024 * 1024 // Set buffer size to 50MB to handle large base64 file payloads
});

// Map socket.id -> { roomId, userId, name }
const activeConnections = new Map();

// Map fileId -> { userId, name, socketId }
const activeTypers = new Map();

io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // Client joins a room
  socket.on('room:join', ({ roomId, userId, name }) => {
    // Join standard socket channel room
    socket.join(roomId);
    
    // Store metadata
    activeConnections.set(socket.id, { roomId, userId, name });
    console.log(`[Room] ${name} (${userId}) joined room: ${roomId}`);

    // Broadcast "user joined" message to others in the room
    socket.to(roomId).emit('room:joined', { userId, name });

    // Send updated user presence list to everyone in the room
    broadcastRoomUsers(roomId);

    // Send active typing lock states to the newly joined peer
    const typingStates = {};
    for (const [fileId, typer] of activeTypers.entries()) {
      const socketDetails = activeConnections.get(typer.socketId);
      if (socketDetails && socketDetails.roomId === roomId) {
        typingStates[fileId] = { userId: typer.userId, name: typer.name };
      }
    }
    socket.emit('room:typing-states', typingStates);
  });

  // Relay file creation
  socket.on('file:created', (fileData) => {
    const client = activeConnections.get(socket.id);
    if (client) {
      console.log(`[File] Created in room ${client.roomId}: ${fileData.name}`);
      socket.to(client.roomId).emit('file:created', fileData);
    }
  });

  // Relay file update/live edit
  socket.on('file:updated', (updateData) => {
    const client = activeConnections.get(socket.id);
    if (client) {
      console.log(`[Update] File edited in room ${client.roomId}: ${updateData.fileId}`);
      socket.to(client.roomId).emit('file:updated', updateData);
    }
  });

  // Relay folder creation
  socket.on('folder:created', (folderData) => {
    const client = activeConnections.get(socket.id);
    if (client) {
      console.log(`[Folder] Created in room ${client.roomId}: ${folderData.name}`);
      socket.to(client.roomId).emit('folder:created', folderData);
    }
  });

  // Relay item renaming
  socket.on('item:renamed', (renameData) => {
    const client = activeConnections.get(socket.id);
    if (client) {
      console.log(`[Rename] Item in room ${client.roomId}: ${renameData.itemId} -> ${renameData.newName}`);
      socket.to(client.roomId).emit('item:renamed', renameData);
    }
  });

  // Relay item deletion
  socket.on('item:deleted', (deleteData) => {
    const client = activeConnections.get(socket.id);
    if (client) {
      console.log(`[Delete] Item in room ${client.roomId}: ${deleteData.itemId}`);
      socket.to(client.roomId).emit('item:deleted', deleteData);
    }
  });

  // Relay room state sync requests (sent by newly joined peers to pull files)
  socket.on('room:sync', (syncData) => {
    const client = activeConnections.get(socket.id);
    if (client) {
      console.log(`[Sync] Action "${syncData.action}" in room ${client.roomId}`);
      socket.to(client.roomId).emit('room:sync', syncData);
    }
  });

  // Handle real-time file typing start
  socket.on('file:typing-start', ({ fileId, userId, name }) => {
    const client = activeConnections.get(socket.id);
    if (client) {
      activeTypers.set(fileId, { userId, name, socketId: socket.id });
      console.log(`[Typing] ${name} (${userId}) started typing in file: ${fileId}`);
      socket.to(client.roomId).emit('file:typing-start', { fileId, userId, name });
    }
  });

  // Handle real-time file typing stop
  socket.on('file:typing-stop', ({ fileId, userId }) => {
    const client = activeConnections.get(socket.id);
    if (client) {
      activeTypers.delete(fileId);
      console.log(`[Typing] User (${userId}) stopped typing in file: ${fileId}`);
      socket.to(client.roomId).emit('file:typing-stop', { fileId, userId });
    }
  });

  // Handle client disconnection
  socket.on('disconnect', () => {
    const client = activeConnections.get(socket.id);
    if (client) {
      console.log(`[Socket] Client disconnected: ${client.name} from room ${client.roomId}`);
      activeConnections.delete(socket.id);
      
      // Release any locks held by this socket
      for (const [fileId, typer] of activeTypers.entries()) {
        if (typer.socketId === socket.id) {
          activeTypers.delete(fileId);
          console.log(`[Typing] Auto-released lock for file: ${fileId} held by disconnected user (${client.userId})`);
          socket.to(client.roomId).emit('file:typing-stop', { fileId, userId: client.userId });
        }
      }

      // Notify other room users that someone left
      socket.to(client.roomId).emit('item:deleted', { itemId: client.userId });
      
      // Update room users presence
      broadcastRoomUsers(client.roomId);
    } else {
      console.log(`[Socket] Unregistered client disconnected: ${socket.id}`);
    }
  });
});

/**
 * Calculates and broadcasts the list of all active users inside a room.
 */
function broadcastRoomUsers(roomId) {
  const usersMap = new Map();
  for (const [sid, client] of activeConnections.entries()) {
    if (client.roomId === roomId) {
      usersMap.set(client.userId, client.name);
    }
  }
  const usersInRoom = Array.from(usersMap.entries()).map(([userId, name]) => ({
    userId,
    name
  }));
  io.to(roomId).emit('room:users', usersInRoom);
}

// Start HTTP Server
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`\n======================================================`);
  console.log(`   share://room Backend Sync Server is running`);
  console.log(`   Port: ${PORT}`);
  console.log(`   Endpoint: http://localhost:${PORT}`);
  console.log(`   Health Check: http://localhost:${PORT}/health`);
  console.log(`======================================================\n`);
});
