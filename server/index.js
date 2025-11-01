const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

// Rooms: { roomId: { players: [socketId], lines: {}, boxes: {}, scores: {socketId: num}, turnIndex: 0 } }
let rooms = {};

io.on("connection", (socket) => {
  console.log("✅ User connected:", socket.id);

  // Create room
  socket.on("createRoom", () => {
    const roomId = Math.random().toString(36).substr(2, 6).toUpperCase();
    rooms[roomId] = {
      players: [socket.id],
      lines: {},
      boxes: {},
      scores: { [socket.id]: 0 },
      turnIndex: 0,
    };
    socket.join(roomId);
    socket.emit("roomCreated", roomId);
    console.log(`🎮 Room ${roomId} created by ${socket.id}`);
  });

  // Join room
  socket.on("joinRoom", (roomId) => {
    const room = rooms[roomId];
    if (!room) {
      socket.emit("roomError", "Invalid Room ID");
      return;
    }
    if (room.players.length >= 2) {
      socket.emit("roomError", "Room already full");
      return;
    }

    room.players.push(socket.id);
    room.scores[socket.id] = 0;
    socket.join(roomId);

    console.log(`👥 ${socket.id} joined ${roomId}`);

    // Reset game state on start (ensure clean game when second player joins)
    room.lines = {};
    room.boxes = {};

    // Emit startGame with players & initial turn
    io.to(roomId).emit("startGame", {
      players: room.players.slice(), // copy
      roomId,
      turn: room.players[room.turnIndex],
      scores: room.scores,
    });

    // Also emit initial scoreUpdate so clients have correct score object
    io.to(roomId).emit("scoreUpdate", room.scores);
  });

  // Line drawn by a player
 // Line drawn by a player
socket.on("lineDrawn", ({ roomId, lineId, playerId }) => {
  const room = rooms[roomId];
  if (!room) return;

  const currentPlayer = room.players[room.turnIndex];
  if (socket.id !== currentPlayer) {
    // ignore if not your turn
    return;
  }

  // if line already drawn, ignore
  if (room.lines[lineId]) return;

  // Save line (authoritative)
  room.lines[lineId] = playerId;

  // Broadcast the new line to all players
  io.to(roomId).emit("lineDrawn", { lineId, playerId });

  // ✅ check if this line completes any boxes (only adjacent boxes)
  const affectedBoxes = getAdjacentBoxes(lineId);
  let newBoxMade = false;

  for (const boxId of affectedBoxes) {
    const [_, r, c] = boxId.split("-").map((v, i) => (i > 0 ? parseInt(v) : v));
    const top = !!room.lines[`h-${r}-${c}`];
    const bottom = !!room.lines[`h-${r + 1}-${c}`];
    const left = !!room.lines[`v-${r}-${c}`];
    const right = !!room.lines[`v-${r}-${c + 1}`];

    if (top && bottom && left && right && !room.boxes[boxId]) {
      room.boxes[boxId] = playerId;
      room.scores[playerId] = (room.scores[playerId] || 0) + 1;
      newBoxMade = true;
      io.to(roomId).emit("boxCompleted", { boxId, playerId });
    }
  }

  // update scores for everyone
  io.to(roomId).emit("scoreUpdate", room.scores);

  // ✅ if NO new box, switch turn
  if (!newBoxMade) {
    room.turnIndex = (room.turnIndex + 1) % room.players.length;
  }

  const nextTurnPlayer = room.players[room.turnIndex];
  io.to(roomId).emit("turnUpdate", nextTurnPlayer);
});


  // Handle disconnect: remove from rooms and clean empty rooms
  socket.on("disconnect", () => {
    console.log("❌ Disconnected:", socket.id);
    for (const roomId in rooms) {
      const room = rooms[roomId];
      if (!room) continue;
      if (room.players.includes(socket.id)) {
        room.players = room.players.filter((id) => id !== socket.id);
        delete room.scores[socket.id];
        // If one player remains, keep room but game paused. If none, delete room.
        if (room.players.length === 0) {
          delete rooms[roomId];
          console.log(`🗑️ Deleted empty room ${roomId}`);
        } else {
          // If one player left, inform remaining player that opponent left
          io.to(room.players[0]).emit("opponentLeft");
        }
      }
    }
  });
});

// Returns array of box IDs adjacent to a given line
function getAdjacentBoxes(lineId) {
  const parts = lineId.split("-");
  const type = parts[0];
  const r = parseInt(parts[1]);
  const c = parseInt(parts[2]);
  const boxes = [];

  if (type === "h") {
    // affects box above and below
    if (r > 0) boxes.push(`b-${r - 1}-${c}`);
    if (r < 5) boxes.push(`b-${r}-${c}`); // GRID_SIZE - 1
  } else if (type === "v") {
    // affects box left and right
    if (c > 0) boxes.push(`b-${r}-${c - 1}`);
    if (c < 5) boxes.push(`b-${r}-${c}`);
  }
  return boxes;
}


// Helper: returns object { 'b-r-c': true } for all boxes fully surrounded by lines


const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));


