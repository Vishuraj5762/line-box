import { useState } from "react";

export default function Room({ socket, setRoomId, setInGame }) {
  const [inputRoom, setInputRoom] = useState("");
  const [createdRoom, setCreatedRoom] = useState("");

  const createRoom = () => {
    socket.emit("createRoom");
    socket.on("roomCreated", (roomId) => {
      setCreatedRoom(roomId);
      setRoomId(roomId);
    });
    socket.on("startGame", () => setInGame(true));
  };

  const joinRoom = () => {
    socket.emit("joinRoom", inputRoom);
    socket.on("startGame", () => {
      setRoomId(inputRoom);
      setInGame(true);
    });
    socket.on("roomFullOrInvalid", () => alert("Invalid room or full!"));
  };

  return (
    <div className="flex flex-col items-center gap-4 bg-gray-800 p-6 rounded-lg shadow-lg">
      <h1 className="text-2xl font-bold">🎮 Line Box Game</h1>

      <button
        className="bg-blue-500 hover:bg-blue-600 px-4 py-2 rounded"
        onClick={createRoom}
      >
        Create Room
      </button>

      {createdRoom && (
        <p>
          Room ID: <span className="text-yellow-400 font-mono">{createdRoom}</span>
        </p>
      )}

      <input
        type="text"
        placeholder="Enter Room ID"
        value={inputRoom}
        onChange={(e) => setInputRoom(e.target.value)}
        className="p-2 rounded text-black"
      />
      <button
        className="bg-green-500 hover:bg-green-600 px-4 py-2 rounded"
        onClick={joinRoom}
      >
        Join Room
      </button>
    </div>
  );
}
