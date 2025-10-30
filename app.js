require('dotenv').config();
const express = require('express');
const http = require('http');
const socketiO = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketiO(server);

const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

// Store users: { socket.id: { name, color } }
const users = {};

// Utility to generate random colors
function getRandomColor() {
  const colors = ["red", "blue", "green", "purple", "orange", "teal", "brown"];
  return colors[Math.floor(Math.random() * colors.length)];
}

io.on("connection", (socket) => {
  // Fired once when a client completes the Socket.IO handshake.
  // `socket` is the connection object for that client; each socket has a unique socket.id.
  console.log("User connected:", socket.id);

  socket.on("join", (data) => {
    // Expectation: client sends { name: "Alice" } after connecting.
    // Store user info keyed by socket.id so later messages can be attributed.
    users[socket.id] = { name: data.name, color: getRandomColor() };
    console.log(`${data.name} joined with color ${users[socket.id].color}`);
  });

  socket.on("send-location", (data) => {
    // Expectation: client sends location payload e.g. { latitude: 12, longitude: 34 }.
    const user = users[socket.id];         // look up the sender's info
    if (!user) return;                     // ignore if they haven't joined (or were removed)
    io.emit("receive-location", {          // broadcast to all connected clients (including sender)
      id: socket.id,                       // socket id to identify the sender
      name: user.name,
      color: user.color,
      latitude: data.latitude,
      longitude: data.longitude,
    });
  });

  socket.on("disconnect", () => {
    // Fired when client disconnects (close, network error, or explicit disconnect).
    io.emit("user-disconnected", socket.id); // inform remaining clients which socket left
    delete users[socket.id];                 // remove user from in-memory map
  });
});


app.get("/", (req, res) => {
  res.render("index");
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});