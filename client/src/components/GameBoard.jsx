import React, { useEffect, useState } from "react";

const GRID_SIZE = 6; // must match server

export default function GameBoard({ socket, roomId, playerId, turn, setTurn }) {
  const [lines, setLines] = useState({});
  const [boxes, setBoxes] = useState({});
  const [scores, setScores] = useState({});

  // listen for server events once
  useEffect(() => {
    // server tells us a line was drawn (authoritative)
    socket.on("lineDrawn", ({ lineId, playerId: drawer }) => {
      setLines((prev) => ({ ...prev, [lineId]: true }));
    });

    // box completed by some player
    socket.on("boxCompleted", ({ boxId, playerId: owner }) => {
      setBoxes((prev) => ({ ...prev, [boxId]: owner }));
    });

    // score update (authoritative)
    socket.on("scoreUpdate", (newScores) => {
      setScores(newScores || {});
    });

    // turn update (authoritative)
    socket.on("turnUpdate", (nextTurn) => {
      setTurn(nextTurn);
    });

    // start a fresh game (2 players joined)
    socket.on("startGame", ({ players, roomId: rid, turn: initialTurn, scores: initialScores }) => {
      setLines({});
      setBoxes({});
      setScores(initialScores || {});
      if (initialTurn) setTurn(initialTurn);
    });

    // optionally handle opponent left
    socket.on("opponentLeft", () => {
      // reset or show message
      // you can setTurn(null) or show UI; here we clear turn so current player can't play alone
      setTurn(null);
      // keep existing lines/boxes as-is or reset depending on UX choice
    });

    return () => {
      socket.off("lineDrawn");
      socket.off("boxCompleted");
      socket.off("scoreUpdate");
      socket.off("turnUpdate");
      socket.off("startGame");
      socket.off("opponentLeft");
    };
  }, [socket, setTurn]);

  // click a line — we only emit to server and optimistically show line locally
  const handleLineClick = (lineId) => {
    if (!playerId) return; // not ready
    if (!turn) return; // no active turn (game not started or opponent left)
    if (playerId !== turn) return; // not your turn
    if (lines[lineId]) return; // already drawn

    // optimistic UI: show immediately
    setLines((prev) => ({ ...prev, [lineId]: true }));

    // send to server — server will validate turn and broadcast back
    socket.emit("lineDrawn", { roomId, lineId, playerId });
  };

  // render grid
  const gridElements = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      // dot
      gridElements.push(
        <div
          key={`dot-${row}-${col}`}
          className="w-4 h-4 bg-white rounded-full relative z-20"
          style={{ gridRow: row * 2 + 1, gridColumn: col * 2 + 1 }}
        />
      );

      // horizontal line
      if (col < GRID_SIZE - 1) {
        const hLineId = `h-${row}-${col}`;
        gridElements.push(
          <div
            key={hLineId}
            onClick={() => handleLineClick(hLineId)}
            className={`transition-all duration-150 relative z-10 rounded ${
              lines[hLineId]
                ? "bg-red-500"
                : playerId === turn
                ? "bg-gray-700 hover:bg-gray-500 cursor-pointer"
                : "bg-gray-600 cursor-not-allowed"
            }`}
            style={{
              gridRow: row * 2 + 1,
              gridColumn: col * 2 + 2,
              height: 10,
              width: 70,
            }}
          />
        );
      }

      // vertical line
      if (row < GRID_SIZE - 1) {
        const vLineId = `v-${row}-${col}`;
        gridElements.push(
          <div
            key={vLineId}
            onClick={() => handleLineClick(vLineId)}
            className={`transition-all duration-150 relative z-10 rounded ${
              lines[vLineId]
                ? "bg-red-500"
                : playerId === turn
                ? "bg-gray-700 hover:bg-gray-500 cursor-pointer"
                : "bg-gray-600 cursor-not-allowed"
            }`}
            style={{
              gridRow: row * 2 + 2,
              gridColumn: col * 2 + 1,
              width: 10,
              height: 70,
            }}
          />
        );
      }

      // box tile
      if (row < GRID_SIZE - 1 && col < GRID_SIZE - 1) {
        const boxId = `b-${row}-${col}`;
        const owner = boxes[boxId];
        gridElements.push(
          <div
            key={boxId}
            style={{ gridRow: row * 2 + 2, gridColumn: col * 2 + 2 }}
            className={`w-[70px] h-[70px] rounded-md transition-all duration-150 ${
              owner ? (owner === playerId ? "bg-yellow-400" : "bg-blue-400") : ""
            }`}
          />
        );
      }
    }
  }

  return (
    <div className="flex flex-col items-center justify-center">
      {/* scoreboard */}
      <div className="flex gap-6 mb-4 text-lg font-semibold text-white">
        <div>
          You: <span className="text-green-400">{scores[playerId] || 0}</span>
        </div>
        <div>
          Opponent:{" "}
          <span className="text-yellow-400">
            {Object.entries(scores)
              .filter(([id]) => id !== playerId)
              .map(([_, val]) => val)[0] || 0}
          </span>
        </div>
      </div>

      {/* turn */}
      <div className="mb-3 text-xl font-semibold">
        {playerId && turn ? (
          playerId === turn ? (
            <span className="text-green-400">Your Turn ✅</span>
          ) : (
            <span className="text-yellow-400">Opponent’s Turn ⏳</span>
          )
        ) : (
          <span className="text-gray-300">Waiting for opponent…</span>
        )}
      </div>

      {/* board */}
      <div
        className="grid select-none"
        style={{
          gridTemplateColumns: `repeat(${GRID_SIZE * 2 - 1}, auto)`,
          gridTemplateRows: `repeat(${GRID_SIZE * 2 - 1}, auto)`,
          gap: 6,
          padding: 10,
        }}
      >
        {gridElements}
      </div>
    </div>
  );
}


