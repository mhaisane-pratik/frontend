import { socket } from "../api/socket";
export default function Login() {
  const login = (username: string) => {
    if (!username.trim()) return;

    // store username for chat room usage
    localStorage.setItem("username", username);

    // go to chat page
    window.location.href = "/chat";
  };

  return (
    <input
      placeholder="Enter your name"
      onKeyDown={(e) =>
        e.key === "Enter" && login(e.currentTarget.value)
      }
    />
  );
}

