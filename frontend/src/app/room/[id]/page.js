"use client";
import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";

export default function Room() {
  const socketRef = useRef(null);
  const peerRef = useRef({});
  const localVideoRef = useRef(null);
  const [stream, setStream] = useState(null);

  useEffect(() => {
    socketRef.current = io("http://localhost:5000");

    // 1. Join the room
    const roomId = window.location.pathname.split("/").pop();
    socketRef.current.emit("join-room", roomId);

    // 2. Get user media
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((myStream) => {
        setStream(myStream);
        localVideoRef.current.srcObject = myStream;
      });

    // 3. When a user joins, create WebRTC offer
    socketRef.current.on("user-joined", (userId) => {
      createOffer(userId);
    });

    // 4. Receive offer
    socketRef.current.on("offer", async ({ from, offer }) => {
      const pc = createPeerConnection(from);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socketRef.current.emit("answer", { to: from, answer });
    });

    // 5. Receive answer
    socketRef.current.on("answer", async ({ from, answer }) => {
      await peerRef.current[from].setRemoteDescription(
        new RTCSessionDescription(answer)
      );
    });

    // 6. Receive ICE candidate
    socketRef.current.on("ice-candidate", ({ from, candidate }) => {
      peerRef.current[from].addIceCandidate(new RTCIceCandidate(candidate));
    });
  }, []);

  function createPeerConnection(userId) {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit("ice-candidate", {
          to: userId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      // Add remote video element dynamically
      console.log("Remote stream received");
    };

    peerRef.current[userId] = pc;
    return pc;
  }

  async function createOffer(userId) {
    const pc = createPeerConnection(userId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socketRef.current.emit("offer", {
      to: userId,
      from: socketRef.current.id,
      offer,
    });
  }

  return (
    <div>
      <h1>Video Room</h1>
      <video autoPlay playsInline ref={localVideoRef}></video>
    </div>
  );
}
