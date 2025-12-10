const express = require('express');
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http, { cors: { origin: "*" } });

io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join-room", (roomId) => {
        socket.join(roomId);
        socket.to(roomId).emit("user-joined", socket.id);
    });

    socket.on("offer", (data) => {
        io.to(data.to).emit("offer", {
            from: data.from,
            offer: data.offer
        });
    });

    socket.on("answer", (data) => {
        io.to(data.to).emit("answer", {
            from: data.from,
            answer: data.answer
        });
    });

    socket.on("ice-candidate", (data) => {
        io.to(data.to).emit("ice-candidate", {
            from: data.from,
            candidate: data.candidate
        });
    });
});

http.listen(5000, () => console.log("Signaling server running"));