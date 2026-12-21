
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

const PORT = process.env.PORT || 3000;
const ROOM = "PEPO-BINGO-001";
const MAX_PLAYERS = 999;
const DRAW_INTERVAL = 4000;

let players = new Map();
let called = [];
let numberPool = [];
let running = false;
let countdownTimer = null;
let drawTimer = null;
let winners = [];

app.get("/", (req, res) => {
  res.send("PEPO GAMES Bingo Server Online");
});

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeCard() {
  const columns = [
    [1, 15],
    [16, 30],
    [31, 45],
    [46, 60],
    [61, 75]
  ];

  const card = Array.from({ length: 5 }, () => []);

  columns.forEach(([min, max], col) => {
    const nums = shuffle(
      Array.from({ length: max - min + 1 }, (_, i) => min + i)
    ).slice(0, 5);

    for (let row = 0; row < 5; row++) {
      card[row][col] = nums[row];
    }
  });

  card[2][2] = "FREE";
  return card;
}

function getCardNumber() {
  const used = new Set(
    [...players.values()].map(p => p.cardNumber)
  );

  const available = [];
  for (let n = 1; n <= 999; n++) {
    if (!used.has(n)) available.push(n);
  }

  return available.length
    ? available[Math.floor(Math.random() * available.length)]
    : null;
}

function hasBingo(card, calledSet) {
  const marked = (r, c) =>
    card[r][c] === "FREE" || calledSet.has(card[r][c]);

  // Horizontal lines
  for (let r = 0; r < 5; r++) {
    if ([0, 1, 2, 3, 4].every(c => marked(r, c))) {
      return true;
    }
  }

  // Vertical lines
  for (let c = 0; c < 5; c++) {
    if ([0, 1, 2, 3, 4].every(r => marked(r, c))) {
      return true;
    }
  }

  // Diagonal lines
  if ([0, 1, 2, 3, 4].every(i => marked(i, i))) {
    return true;
  }

  if ([0, 1, 2, 3, 4].every(i => marked(i, 4 - i))) {
    return true;
  }

  return false;
}

function sendStates() {
  const calledSet = new Set(called);

  for (const p of players.values()) {
    io.to(p.id).emit("bingo_state", {
      room: ROOM,
      card: p.card,
      cardNumber: p.cardNumber,
      name: p.name,
      called,
      running,
      players: players.size,
      winners
    });
  }
}

function stopTimers() {
  clearTimeout(countdownTimer);
  clearInterval(drawTimer);
  countdownTimer = null;
  drawTimer = null;
}

function startRound() {
  stopTimers();

  called = [];
  winners = [];
  numberPool = shuffle(
    Array.from({ length: 75 }, (_, i) => i + 1)
  );

  running = true;

  // Give players time to enter the room.
  io.to(ROOM).emit("bingo_status", {
    message: "New round! Numbers begin in 10 seconds."
  });

  let remaining = 10;

  io.to(ROOM).emit("bingo_countdown", remaining);

  countdownTimer = setInterval(() => {
    remaining--;

    io.to(ROOM).emit("bingo_countdown", remaining);

    if (remaining <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      drawNumber();
      drawTimer = setInterval(drawNumber, DRAW_INTERVAL);
    }
  }, 1000);

  sendStates();
}

function drawNumber() {
  if (!running || numberPool.length === 0) {
    stopTimers();
    running = false;

    io.to(ROOM).emit("bingo_status", {
      message: "All 75 numbers have been called."
    });

    sendStates();
    return;
  }

  const number = numberPool.pop();

  if (called.includes(number)) return;

  called.push(number);

  const calledSet = new Set(called);

  // Check every player on the server.
  const roundWinners = [];

  for (const p of players.values()) {
    if (hasBingo(p.card, calledSet)) {
      roundWinners.push({
        name: p.name,
        cardNumber: p.cardNumber
      });
    }
  }

  io.to(ROOM).emit("bingo_number", {
    number,
    called,
    players: players.size
  });

  if (roundWinners.length > 0) {
    winners = roundWinners;
    running = false;
    stopTimers();

    io.to(ROOM).emit("bingo_winners", {
      winners,
      number,
      message: "BINGO! Winner verified by server."
    });
  }

  sendStates();
}

io.on("connection", socket => {
  console.log("Player connected:", socket.id);

  socket.on("join_bingo", data => {
    if (players.size >= MAX_PLAYERS) {
      socket.emit("bingo_error", {
        message: "Bingo room is full."
      });
      return;
    }

    const cardNumber = getCardNumber();

    if (cardNumber === null) {
      socket.emit("bingo_error", {
        message: "No cards available."
      });
      return;
    }

    const name = String(data?.name || "Guest")
      .replace(/[<>]/g, "")
      .trim()
      .slice(0, 20) || "Guest";

    const player = {
      id: socket.id,
      name,
      cardNumber,
      card: makeCard()
    };

    players.set(socket.id, player);
    socket.join(ROOM);

    socket.emit("bingo_joined", {
      room: ROOM,
      cardNumber
    });

    io.to(ROOM).emit("bingo_players", {
      count: players.size
    });

    sendStates();

    // First player starts the room.
    if (!running && !countdownTimer && !drawTimer &&
        winners.length === 0 && called.length === 0) {
      startRound();
    }
  });

  socket.on("next_bingo_round", () => {
    if (!players.has(socket.id)) return;
    if (running) return;

    for (const p of players.values()) {
      p.cardNumber = getCardNumberForExistingPlayer(p.id);
      p.card = makeCard();
    }

    startRound();
  });

  socket.on("disconnect", () => {
    players.delete(socket.id);

    io.to(ROOM).emit("bingo_players", {
      count: players.size
    });

    sendStates();

    if (players.size === 0) {
      stopTimers();
      called = [];
      winners = [];
      numberPool = [];
      running = false;
    }

    console.log("Player disconnected:", socket.id);
  });
});

function getCardNumberForExistingPlayer(id) {
  const used = new Set(
    [...players.values()]
      .filter(p => p.id !== id)
      .map(p => p.cardNumber)
  );

  const available = [];
  for (let n = 1; n <= 999; n++) {
    if (!used.has(n)) available.push(n);
  }

  return available[Math.floor(Math.random() * available.length)];
}

server.listen(PORT, "0.0.0.0", () => {
  console.log(`PEPO GAMES running on port ${PORT}`);
});
