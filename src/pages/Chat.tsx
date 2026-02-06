import { useEffect, useState, useRef } from "react";
import { socket } from "../api/socket";

function getRoomId(user1: string, user2: string) {
  return [user1.trim().toLowerCase(), user2.trim().toLowerCase()].sort().join("_");
}

export default function Chat() {
  const username = localStorage.getItem("username");
  const [partner, setPartner] = useState("");
  const [roomId, setRoomId] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState("");
  const [isPartnerOnline, setIsPartnerOnline] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll and Mark as Read logic
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });

    const unreadIds = messages
      .filter((m) => m.username !== username && !m.is_read)
      .map((m) => m.id);

    if (unreadIds.length > 0 && roomId) {
      socket.emit("mark_read", { messageIds: unreadIds, roomId });
    }
  }, [messages, roomId, username]);

  useEffect(() => {
    if (!username) { window.location.href = "/"; return; }

    socket.on("chat_history", (history) => setMessages(history));
    
    socket.on("receive_message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("messages_read", ({ messageIds }) => {
      setMessages((prev) =>
        prev.map((m) => (messageIds.includes(m.id) ? { ...m, is_read: true } : m))
      );
    });

    socket.on("user_status", ({ username: u, status }) => {
      if (u !== username) setIsPartnerOnline(status === "online");
    });

    socket.on("typing", ({ username: u, status }) => {
      setTyping(status ? `${u} is typing...` : "");
    });

    return () => {
      socket.off("chat_history");
      socket.off("receive_message");
      socket.off("messages_read");
      socket.off("user_status");
      socket.off("typing");
    };
  }, [username]);

  const joinRoom = () => {
    if (!partner.trim()) return;
    const rid = getRoomId(username!, partner);
    socket.emit("join_room", { username, roomId: rid });
    setRoomId(rid);
  };

  const send = () => {
    if (!text.trim()) return;
    socket.emit("send_message", text);
    socket.emit("typing", false);
    setText("");
  };

  return (
    <div style={styles.container}>
      {!roomId ? (
        <div style={styles.setupBox}>
          <h3>New Chat</h3>
          <input 
            style={styles.input} 
            placeholder="Recipient username..." 
            value={partner} 
            onChange={(e) => setPartner(e.target.value)} 
          />
          <button style={styles.button} onClick={joinRoom}>Start Chatting</button>
        </div>
      ) : (
        <div style={styles.chatWrapper}>
          <div style={styles.header}>
            <div>
              <div style={{ fontWeight: "bold" }}>{partner}</div>
              <div style={{ fontSize: 12, color: isPartnerOnline ? "#4CAF50" : "#888" }}>
                {isPartnerOnline ? "● Online" : "Offline"}
              </div>
            </div>
          </div>

          <div style={styles.messageList}>
            {messages.map((m, i) => {
              const isMe = m.username === username;
              return (
                <div key={i} style={{ ...styles.messageRow, alignSelf: isMe ? "flex-end" : "flex-start" }}>
                  <div style={{ ...styles.bubble, background: isMe ? "#dcf8c6" : "#fff" }}>
                    <div style={styles.msgText}>{m.message_text}</div>
                    <div style={styles.msgMeta}>
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {isMe && (
                        <span style={{ marginLeft: 4, color: m.is_read ? "#34B7F1" : "#999" }}>
                          {m.is_read ? "✓✓" : "✓"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={scrollRef} />
          </div>

          <div style={styles.footer}>
            <div style={styles.typingIndicator}>{typing}</div>
            <div style={styles.inputRow}>
              <input
                style={styles.chatInput}
                value={text}
                placeholder="Type a message"
                onChange={(e) => {
                  setText(e.target.value);
                  socket.emit("typing", true);
                }}
                onKeyDown={(e) => e.key === "Enter" && send()}
              />
              <button style={styles.sendBtn} onClick={send}>Send</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: any = {
  container: { height: "100vh", display: "flex", justifyContent: "center", alignItems: "center", background: "#f0f2f5", fontFamily: "sans-serif" },
  setupBox: { background: "#fff", padding: 30, borderRadius: 8, boxShadow: "0 2px 10px rgba(0,0,0,0.1)", textAlign: "center" },
  chatWrapper: { width: "100%", maxWidth: 500, height: "90vh", background: "#e5ddd5", display: "flex", flexDirection: "column", borderRadius: 10, overflow: "hidden", boxShadow: "0 10px 25px rgba(0,0,0,0.1)" },
  header: { padding: "15px 20px", background: "#0c2b88", color: "#fff", display: "flex", alignItems: "center" },
  messageList: { flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 8 },
  messageRow: { maxWidth: "80%", display: "flex" },
  bubble: { padding: "8px 12px", borderRadius: 8, boxShadow: "0 1px 1px rgba(0,0,0,0.1)", position: "relative" },
  msgText: { fontSize: 15, color: "#303030", marginBottom: 2 },
  msgMeta: { fontSize: 10, color: "#888", textAlign: "right", display: "flex", justifyContent: "flex-end", alignItems: "center" },
  footer: { padding: 10, background: "#f0f0f0" },
  inputRow: { display: "flex", gap: 10 },
  chatInput: { flex: 1, padding: 12, borderRadius: 25, border: "none", outline: "none" },
  sendBtn: { padding: "0 20px", borderRadius: 25, border: "none", background: "#075e54", color: "#fff", cursor: "pointer" },
  typingIndicator: { fontSize: 12, color: "#666", height: 15, marginBottom: 5, paddingLeft: 10 },
  input: { padding: 10, marginBottom: 10, width: "100%", boxSizing: "border-box" },
  button: { width: "100%", padding: 10, background: "#075e54", color: "#fff", border: "none", borderRadius: 5, cursor: "pointer" }
};