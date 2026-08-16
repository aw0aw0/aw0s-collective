const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Tell Express to trust Render's proxy so we can see the real IP address
app.set('trust proxy', true);

let messages = [];
// This is our memory bank for IP addresses and Names
let ipToName = {}; 

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
      <title>aw0's collective</title>
      <style>
          * { margin: 0; padding: 0; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
          body { background-color: #0f0f0f; color: #e0e0e0; display: flex; justify-content: center; height: 100vh; }
          .app-container { width: 100%; max-width: 600px; display: flex; flex-direction: column; background-color: #1a1a1a; box-shadow: 0 0 20px rgba(0,0,0,0.5); }
          header { display: flex; align-items: center; padding: 15px; background-color: #111; border-bottom: 1px solid #333; position: sticky; top: 0; z-index: 5; }
          .logo { width: 45px; height: 45px; border-radius: 50%; margin-right: 15px; border: 1px solid #444; object-fit: cover; background: #000; }
          .header-text h1 { font-size: 1.1rem; font-weight: 700; text-transform: lowercase; }
          .header-text span { font-size: 0.8rem; color: #888; }
          .hidden { display: none !important; }
          .prompt-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.95); display: flex; justify-content: center; align-items: center; z-index: 10; padding: 20px; }
          .prompt-box { background: #222; padding: 30px; border-radius: 16px; text-align: center; width: 100%; max-width: 350px; border: 1px solid #444; }
          .prompt-box h2 { margin-bottom: 10px; font-size: 1.3rem; }
          .prompt-box p { font-size: 0.85rem; color: #aaa; margin-bottom: 20px; }
          .prompt-box input { width: 100%; padding: 15px; margin-bottom: 15px; border-radius: 10px; border: 1px solid #444; background: #111; color: #fff; outline: none; font-size: 16px; }
          .prompt-box button { width: 100%; padding: 15px; border: none; border-radius: 10px; background: #fff; color: #000; font-weight: bold; cursor: pointer; font-size: 16px; }
          #chat-box { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
          .message { max-width: 85%; padding: 12px 16px; border-radius: 18px; line-height: 1.4; word-wrap: break-word; }
          .message .name { font-size: 0.75rem; font-weight: bold; margin-bottom: 4px; display: block; opacity: 0.8; }
          .message.received { background: #2a2a2a; align-self: flex-start; border-bottom-left-radius: 4px; }
          .message.sent { background: #ffffff; color: #000; align-self: flex-end; border-bottom-right-radius: 4px; }
          .input-area { display: flex; padding: 12px; background: #111; border-top: 1px solid #333; padding-bottom: max(12px, env(safe-area-inset-bottom)); }
          #message-input { flex: 1; padding: 14px 16px; border-radius: 24px; border: 1px solid #333; background: #1a1a1a; color: #fff; outline: none; font-size: 16px; }
          #send-btn { background: #fff; color: #000; border: none; padding: 0 22px; margin-left: 10px; border-radius: 24px; font-weight: bold; cursor: pointer; font-size: 16px; }
      </style>
  </head>
  <body>
      <div class="app-container">
          <header>
              <img src="https://z-cdn-media.chatglm.cn/files/d66c8688-642b-427c-8e9d-54bc318229b2.png" alt="Logo" class="logo" onerror="this.src='https://placehold.co/45x45/000000/FFFFFF/png?text=aw0'">
              <div class="header-text">
                  <h1>aw0's collective</h1>
                  <span>Professional Editing Services</span>
              </div>
          </header>

          <div id="username-prompt" class="prompt-overlay">
              <div class="prompt-box">
                  <h2>Start Chatting</h2>
                  <p>i will not asks for your private informations in the group chat. trial stage</p>
                  <input type="text" id="username-input" placeholder="Your name..." autocomplete="off">
                  <button id="join-btn">Enter Chat</button>
              </div>
          </div>

          <div id="chat-container" class="hidden">
              <div id="chat-box"></div>
              <div class="input-area">
                  <input type="text" id="message-input" placeholder="Type a message..." autocomplete="off">
                  <button id="send-btn">Send</button>
              </div>
          </div>
      </div>

      <script src="/socket.io/socket.io.js"></script>
      <script>
          const socket = io();
          let myLockedName = '';

          const usernamePrompt = document.getElementById('username-prompt');
          const usernameInput = document.getElementById('username-input');
          const joinBtn = document.getElementById('join-btn');
          const chatContainer = document.getElementById('chat-container');
          const chatBox = document.getElementById('chat-box');
          const messageInput = document.getElementById('message-input');
          const sendBtn = document.getElementById('send-btn');

          // 1. If server remembers IP, it sends 'auto joined'. Skip prompt completely!
          socket.on('auto joined', (name) => {
              myLockedName = name;
              usernamePrompt.classList.add('hidden');
              chatContainer.classList.remove('hidden');
              messageInput.focus();
          });

          // 2. New user clicks "Enter Chat" -> Sends name to server
          joinBtn.addEventListener('click', () => {
              const name = usernameInput.value.trim();
              if (name) {
                  socket.emit('lock username', name);
              }
          });

          // 3. Server confirms name is locked -> Open the chat
          socket.on('username locked', (name) => {
              myLockedName = name;
              usernamePrompt.classList.add('hidden');
              chatContainer.classList.remove('hidden');
              messageInput.focus();
          });

          // 4. Send Message
          function sendMessage() {
              const msg = messageInput.value.trim();
              if (msg) {
                  socket.emit('chat message', msg);
                  messageInput.value = '';
                  messageInput.focus();
              }
          }

          sendBtn.addEventListener('click', sendMessage);
          messageInput.addEventListener('keypress', (e) => {
              if (e.key === 'Enter') sendMessage();
          });

          // 5. Receive Previous Messages
          socket.on('previous messages', (msgs) => {
              msgs.forEach(msg => {
                  displayMessage(msg, msg.username === myLockedName);
              });
              chatBox.scrollTop = chatBox.scrollHeight;
          });

          // 6. Receive Real-time Messages
          socket.on('chat message', (data) => {
              displayMessage(data, data.username === myLockedName);
              chatBox.scrollTop = chatBox.scrollHeight;
          });

          function displayMessage(data, isSent) {
              const div = document.createElement('div');
              div.classList.add('message');
              div.classList.add(isSent ? 'sent' : 'received');
              
              const nameSpan = document.createElement('span');
              nameSpan.classList.add('name');
              nameSpan.innerText = data.username;
              
              const textNode = document.createTextNode(data.message);
              
              div.appendChild(nameSpan);
              div.appendChild(textNode);
              chatBox.appendChild(div);
          }
      </script>
  </body>
  </html>`);
});

// --- BACKEND LOGIC ---

io.on('connection', (socket) => {
    // Send previous messages to the new user
    socket.emit('previous messages', messages);

    // Get the user's real IP address (Render uses proxy headers)
    let rawIp = socket.handshake.headers['x-forwarded-for'] || socket.handshake.address;
    let clientIp = Array.isArray(rawIp) ? rawIp[0] : rawIp;
    if (typeof clientIp === 'string' && clientIp.includes(',')) {
        clientIp = clientIp.split(',')[0].trim();
    }

    // CHECK IP: If we already know this IP, lock their old name immediately
    if (ipToName[clientIp]) {
        socket.username = ipToName[clientIp];
        socket.emit('auto joined', socket.username);
    }

    // If new user submits a name
    socket.on('lock username', (name) => {
        // If their IP is already saved, ignore the new name and use the old one
        if (ipToName[clientIp]) {
            socket.username = ipToName[clientIp];
            socket.emit('username locked', socket.username);
            return;
        }
        
        // If new IP, save the name to our memory bank
        socket.username = name;
        ipToName[clientIp] = name; // Lock IP to this name forever
        socket.emit('username locked', name);
    });

    // When user sends a message
    socket.on('chat message', (msg) => {
        if (!socket.username) return; // Ignore if no name

        const data = {
            username: socket.username,
            message: msg
        };

        messages.push(data);
        if (messages.length > 100) messages.shift();
        io.emit('chat message', data);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log('aw0s collective server running on port ' + PORT);
});
