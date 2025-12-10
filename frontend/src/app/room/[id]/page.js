"use client";
import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";

export default function Room() {
  const socketRef = useRef(null);
  const peerRef = useRef({});
  const localVideoRef = useRef(null);
  const [stream, setStream] = useState(null);

  useEffect(() => {
    const init = async () => {
      socketRef.current = io("http://localhost:5000");

      // 1. Get local media first
      const myStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      setStream(myStream);
      localVideoRef.current.srcObject = myStream;

      // 2. Now join the room AFTER stream is ready
      const roomId = window.location.pathname.split("/").pop();
      socketRef.current.emit("join-room", roomId);

      // 3. When someone joins
      socketRef.current.on("user-joined", (userId) => {
        if (!stream) return; // safety check
        createOffer(userId);
      });

      // 4. Handle offer, answer, candidates
      socketRef.current.on("offer", handleOffer);
      socketRef.current.on("answer", handleAnswer);
      socketRef.current.on("ice-candidate", handleIceCandidate);
    };

    init();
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
