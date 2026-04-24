const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { wordPacks, getRandomWord } = require("./words");

const app = express();
app.use(cors());

const server = http.createServer(app);
const CLIENT_URL = process.env.CLIENT_URL || "*";

const io = new Server(server, {
  cors: { origin: CLIENT_URL, methods: ["GET", "POST"] },
});

// roomCode -> { players, host, state, word, spyId, votes, category }
const rooms = {};

function generateCode() {
  return Math.random().toString(36).substring(2, 7).toUpperCase();
}

function getRoomPlayers(roomCode) {
  return rooms[roomCode]?.players || [];
}

io.on("connection", (socket) => {
  console.log("connected:", socket.id);

  // Create room
  socket.on("create_room", ({ name }) => {
    const code = generateCode();
    rooms[code] = {
      players: [{ id: socket.id, name, isHost: true, voted: false }],
      host: socket.id,
      state: "lobby", // lobby | playing | voting | result
      word: null,
      spyId: null,
      votes: {},
      category: null,
    };
    socket.join(code);
    socket.emit("room_created", { code });
    io.to(code).emit("room_update", rooms[code]);
  });

  // Join room
  socket.on("join_room", ({ name, code }) => {
    const room = rooms[code];
    if (!room) return socket.emit("error", "Room not found.");
    if (room.state !== "lobby") return socket.emit("error", "Game already started.");
    if (room.players.length >= 10) return socket.emit("error", "Room is full.");

    room.players.push({ id: socket.id, name, isHost: false, voted: false });
    socket.join(code);
    socket.emit("room_joined", { code });
    io.to(code).emit("room_update", room);
  });

  // Start game
  socket.on("start_game", ({ code, category }) => {
    const room = rooms[code];
    if (!room || room.host !== socket.id) return;
    if (room.players.length < 3) return socket.emit("error", "Need at least 3 players.");

    const word = getRandomWord(category);
    const spyIndex = Math.floor(Math.random() * room.players.length);
    const spyId = room.players[spyIndex].id;

    room.state = "playing";
    room.word = word;
    room.spyId = spyId;
    room.category = category;
    room.votes = {};
    room.players.forEach((p) => (p.voted = false));

    // Send each player their word (spy gets null)
    room.players.forEach((player) => {
      io.to(player.id).emit("game_started", {
        word: player.id === spyId ? null : word,
        category,
        isSpy: player.id === spyId,
        players: room.players.map((p) => ({ id: p.id, name: p.name })),
      });
    });

    io.to(code).emit("room_update", { ...room, word: "hidden", spyId: "hidden" });
  });

  // Start voting
  socket.on("start_voting", ({ code }) => {
    const room = rooms[code];
    if (!room || room.host !== socket.id) return;
    room.state = "voting";
    io.to(code).emit("voting_started", {
      players: room.players.map((p) => ({ id: p.id, name: p.name })),
    });
  });

  // Cast vote
  socket.on("cast_vote", ({ code, targetId }) => {
    const room = rooms[code];
    if (!room || room.state !== "voting") return;

    const voter = room.players.find((p) => p.id === socket.id);
    if (!voter || voter.voted) return;

    voter.voted = true;
    room.votes[targetId] = (room.votes[targetId] || 0) + 1;

    const allVoted = room.players.every((p) => p.voted);
    io.to(code).emit("vote_update", {
      votedCount: room.players.filter((p) => p.voted).length,
      total: room.players.length,
    });

    if (allVoted) {
      // Find most voted
      let maxVotes = 0;
      let eliminatedId = null;
      for (const [id, count] of Object.entries(room.votes)) {
        if (count > maxVotes) { maxVotes = count; eliminatedId = id; }
      }

      const spyCaught = eliminatedId === room.spyId;
      const spy = room.players.find((p) => p.id === room.spyId);
      const eliminated = room.players.find((p) => p.id === eliminatedId);

      room.state = "result";
      io.to(code).emit("game_result", {
        spyCaught,
        spyName: spy?.name,
        eliminatedName: eliminated?.name,
        word: room.word,
        votes: room.votes,
        players: room.players.map((p) => ({ id: p.id, name: p.name })),
      });
    }
  });

  // Reset to lobby
  socket.on("reset_game", ({ code }) => {
    const room = rooms[code];
    if (!room || room.host !== socket.id) return;
    room.state = "lobby";
    room.word = null;
    room.spyId = null;
    room.votes = {};
    room.category = null;
    room.players.forEach((p) => (p.voted = false));
    io.to(code).emit("room_update", room);
  });

  // Disconnect
  socket.on("disconnect", () => {
    for (const code in rooms) {
      const room = rooms[code];
      const idx = room.players.findIndex((p) => p.id === socket.id);
      if (idx === -1) continue;

      room.players.splice(idx, 1);

      if (room.players.length === 0) {
        delete rooms[code];
      } else {
        // Reassign host if needed
        if (room.host === socket.id) {
          room.host = room.players[0].id;
          room.players[0].isHost = true;
        }
        io.to(code).emit("room_update", room);
        io.to(code).emit("player_left", { name: socket.id });
      }
      break;
    }
  });
});

app.get("/categories", (req, res) => {
  res.json(Object.keys(wordPacks));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
