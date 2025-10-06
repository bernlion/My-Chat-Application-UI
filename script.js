// === User Database (Name + Password + Profile Image) ===
let users = JSON.parse(localStorage.getItem("users"));
if (!users || users.length === 0) {
  users = [
    { id: "Aarthese", password: "951323104001", img: "img/aarthese.jpg" },
    { id: "Ashokraja", password: "951323104011", img: "img/ashokraja.jpg" },
    { id: "Bern", password: "951323104015", img: "bern.jpg" },
    { id: "Mariyappan", password: "951323104030", img: "img/mariyappan.jpg" },
    { id: "Santhiyagu Sabin", password: "951323104042", img: "img/santhiyagu.jpg" }
  ];
}

// === Login Function ===
function loginUser() {
  event.preventDefault();
  const userId = document.getElementById("username").value.trim();
  const pass = document.getElementById("password").value.trim();

  const user = users.find(u => u.id === userId && u.password === pass);

  if (user) {
    // Save logged-in user to session
    sessionStorage.setItem("loggedUser", JSON.stringify(user));
    window.location.href = "chatlist.html";
  } else {
    alert("❌ Invalid Username or Password");
  }
  return false; // prevent form submit
}

// === Open a specific chat ===
function openChat(name) {
  window.location.href = "chat.html?user=" + encodeURIComponent(name);
}

// === Logout ===
function logoutUser() {
  sessionStorage.removeItem("loggedUser");
  window.location.href = "login.html";
}

// === Go to page ===
function goTo(page) {
  window.location.href = page;
}

// === Simple Encryption Functions ===
function encrypt(text, key) {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result);
}

function decrypt(encrypted, key) {
  let text = atob(encrypted);
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
}

// === Load Messages ===
function loadMessages(chatKey, password, chatWindow) {
  const encrypted = localStorage.getItem(chatKey);
  if (encrypted) {
    try {
      const decrypted = decrypt(encrypted, password);
      const messages = JSON.parse(decrypted);
      messages.forEach(msg => {
        const messageDiv = document.createElement("div");
        messageDiv.classList.add("message", msg.type);
        messageDiv.textContent = msg.text;
        chatWindow.appendChild(messageDiv);
      });
      chatWindow.scrollTop = chatWindow.scrollHeight;
    } catch (e) {
      console.error("Failed to load messages", e);
    }
  }
}

// === Load Messages from Both Directions ===
function loadAllMessages(loggedUserId, chatName, password, chatWindow) {
  const chatKey1 = "chat_" + loggedUserId + "_" + chatName;
  const chatKey2 = "chat_" + chatName + "_" + loggedUserId;

  const allMessages = [];

  // Load from first key
  const encrypted1 = localStorage.getItem(chatKey1);
  if (encrypted1) {
    try {
      const decrypted1 = decrypt(encrypted1, password);
      const messages1 = JSON.parse(decrypted1);
      messages1.forEach(msg => allMessages.push(msg));
    } catch (e) {
      console.error("Failed to load messages from " + chatKey1, e);
    }
  }

  // Load from second key only if different
  if (chatKey1 !== chatKey2) {
    const encrypted2 = localStorage.getItem(chatKey2);
    if (encrypted2) {
      try {
        const decrypted2 = decrypt(encrypted2, password);
        const messages2 = JSON.parse(decrypted2);
        messages2.forEach(msg => allMessages.push(msg));
      } catch (e) {
        console.error("Failed to load messages from " + chatKey2, e);
      }
    }
  }

  // Sort messages by index or add timestamp if needed, but for now, assume order is preserved
  allMessages.forEach(msg => {
    const messageDiv = document.createElement("div");
    messageDiv.classList.add("message", msg.type);
    messageDiv.textContent = msg.text;
    chatWindow.appendChild(messageDiv);
  });
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// === Save Messages ===
function saveMessages(chatKey, password, messages) {
  const json = JSON.stringify(messages);
  const encrypted = encrypt(json, password);
  localStorage.setItem(chatKey, encrypted);
}

// === Chat Page Setup ===
document.addEventListener("DOMContentLoaded", () => {
  const loggedUser = JSON.parse(sessionStorage.getItem("loggedUser"));
  if (!loggedUser) {
    window.location.href = "login.html";
    return;
  }

  // Show chat name from URL
  const params = new URLSearchParams(window.location.search);
  const chatName = params.get("user");
  if (chatName) {
    const chatTitle = document.getElementById("chatName");
    if (chatTitle) chatTitle.textContent = chatName;
  }

  // Chat messaging
  const sendBtn = document.querySelector(".chat-input button");
  const inputField = document.querySelector(".chat-input input");
  const chatWindow = document.querySelector(".chat-window");

  if (sendBtn && inputField && chatWindow && chatName) {
    const chatKey = "chat_" + loggedUser.id + "_" + chatName;
    const password = loggedUser.password;

    // Load existing messages
    loadAllMessages(loggedUser.id, chatName, password, chatWindow);

    sendBtn.addEventListener("click", () => {
      const msg = inputField.value.trim();
      if (msg !== "") {
        const messageDiv = document.createElement("div");
        messageDiv.classList.add("message", "sent");
        messageDiv.textContent = msg;
        chatWindow.appendChild(messageDiv);
        inputField.value = "";
        chatWindow.scrollTop = chatWindow.scrollHeight;

        // Collect all messages
        const messages = [];
        chatWindow.querySelectorAll(".message").forEach(div => {
          messages.push({
            text: div.textContent,
            type: div.classList.contains("sent") ? "sent" : "received"
          });
        });

        // Save messages for logged in user
        saveMessages(chatKey, password, messages);

        // Also save message as received for the chat partner
        const partnerChatKey = "chat_" + chatName + "_" + loggedUser.id;
        let partnerMessages = [];
        const encryptedPartner = localStorage.getItem(partnerChatKey);
        if (encryptedPartner) {
          try {
            const decryptedPartner = decrypt(encryptedPartner, password);
            partnerMessages = JSON.parse(decryptedPartner);
          } catch (e) {
            console.error("Failed to load partner messages", e);
          }
        }
        partnerMessages.push({ text: msg, type: "received" });
        saveMessages(partnerChatKey, password, partnerMessages);
      }
    });

    inputField.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        sendBtn.click();
      }
    });
  }
});
