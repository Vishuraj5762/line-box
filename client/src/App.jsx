import React, { useState, useEffect } from "react";
import io from "socket.io-client";
import GameBoard from "./components/GameBoard.jsx";

const socket = io("http://localhost:5000");

export default function App() {
  const [roomId, setRoomId] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");
  const [turn, setTurn] = useState(null);

  // useEffect(() => {
  //   setPlayerId(socket.id);

  //   socket.on("roomCreated", (id) => {
  //     setRoomId(id);
  //   });

  //   socket.on("startGame", ({ players, roomId }) => {
  //     setJoined(true);
  //     setTurn(players[0]); // first player starts
  //     console.log("Game started:", roomId, players);
  //   });

  //   socket.on("roomError", (msg) => {
  //     setError(msg);
  //   });

  //   socket.on("turnUpdate", (nextPlayerId) => {
  //     setTurn(nextPlayerId);
  //   });

  //   return () => {
  //     socket.off("roomCreated");
  //     socket.off("startGame");
  //     socket.off("roomError");
  //     socket.off("turnUpdate");
  //   };
  // }, []);

  useEffect(() => {
  socket.on("connect", () => {
    setPlayerId(socket.id);
  });

  socket.on("roomCreated", (id) => {
    setRoomId(id);
  });

  socket.on("startGame", ({ players, roomId }) => {
    setJoined(true);
    setTurn(players[0]); // first player starts
  });

  socket.on("roomError", (msg) => {
    setError(msg);
  });

  socket.on("turnUpdate", (nextPlayerId) => {
    setTurn(nextPlayerId);
  });

  return () => {
    socket.off("connect");
    socket.off("roomCreated");
    socket.off("startGame");
    socket.off("roomError");
    socket.off("turnUpdate");
  };
}, []);

  const createRoom = () => {
    socket.emit("createRoom");
  };

  const joinRoom = () => {
    if (roomId.trim()) socket.emit("joinRoom", roomId.trim());
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-bold">🎮 Line Box Game</h1>

      {!joined ? (
        <div className="flex flex-col gap-3 items-center">
          <button
            onClick={createRoom}
            className="bg-green-600 px-4 py-2 rounded hover:bg-green-700"
          >
            Create Room
          </button>

          {roomId && (
            <div className="text-yellow-400">
              Room ID: <span className="font-bold">{roomId}</span>
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value.toUpperCase())}
              placeholder="Enter Room ID"
              className="px-3 py-2 rounded text-black"
            />
            <button
              onClick={joinRoom}
              className="bg-blue-600 px-4 py-2 rounded hover:bg-blue-700"
            >
              Join Room
            </button>
          </div>

          {error && <div className="text-red-500">{error}</div>}
        </div>
      ) : (
        <GameBoard
  socket={socket}
  roomId={roomId}
  turn={turn}
  setTurn={setTurn}  // ✅ add this
  playerId={playerId}
/>
      )}
    </div>
  );
}

