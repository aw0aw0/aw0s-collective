const express = require('express');
const Filter = require('bad-words');
const nodemailer = require('nodemailer');

const app = express();
const filter = new Filter();

// Custom profanity additions (Add as many words as you want in any language)
const customBadWords = ['tanga', 'bobo', 'ulol', 'putang', 'gago', 'hayop', 'buang', 'puta', 'pendejo', 'imbecile'];
customBadWords.forEach(word => filter.addWords(word));

let posts = [];
const MAX_POSTS = 1000; // Storage limit before emailing you

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  let postsHtml = posts.map(post => `
    <div class="card">
      <p class="post-text">${post.text}</p>
      <div class="post-meta">
        <span class="anonymous">anonymous</span>
        <span class="timestamp">${post.timestamp}</span>
      </div>
    </div>
  `).join('');

  res.send(`<!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
      <title>AW0 Collective's Freedom Wall</title>
      <style>
          * { margin: 0; padding: 0; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
          body { background-color: #0A0A0A; color: #F2F0E8; display: flex; justify-content: center; min-height: 100vh; padding-bottom: 50px; }
          .container { width: 100%; max-width: 600px; padding: 20px; }
          
          /* Header */
          header { text-align: center; margin-bottom: 30px; }
          .logo-img { width: 60px; height: 60px; border-radius: 50%; margin-bottom: 15px; border: 2px solid #39FF14; object-fit: cover; background: #000; }
          .header-title { font-size: 1.5rem; font-weight: 800; letter-spacing: 2px; color: #F2F0E8; }
          .header-subtitle { font-size: 0.9rem; color: #8A8A8A; letter-spacing: 1px; margin-top: 5px; }
          
          /* Welcome Section */
          .welcome { text-align: center; margin-bottom: 30px; font-size: 1.2rem; font-weight: 700; line-height: 1.5; color: #F2F0E8; }
          .highlight { color: #39FF14; }
          
          /* Post Box */
          .post-box { background-color: #171717; padding: 20px; border-radius: 12px; margin-bottom: 30px; border: 1px solid #333; }
          textarea { width: 100%; background: #0A0A0A; border: 1px solid #444; border-radius: 8px; padding: 15px; color: #F2F0E8; font-size: 16px; resize: none; outline: none; min-height: 100px; }
          textarea:focus { border-color: #39FF14; }
          .post-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
          .word-count { font-size: 0.8rem; color: #8A8A8A; }
          .post-btn { background: #39FF14; color: #0A0A0A; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 800; cursor: pointer; font-size: 16px; transition: 0.2s; }
          .post-btn:disabled { background: #333; color: #555; cursor: not-allowed; }
          
          /* Freedom Wall Posts */
          .wall { display: flex; flex-direction: column; gap: 15px; }
          .card { background-color: #171717; padding: 20px; border-radius: 12px; border-left: 4px solid #39FF14; }
          .post-text { font-size: 1rem; line-height: 1.5; color: #F2F0E8; margin-bottom: 10px; word-wrap: break-word; }
          .post-meta { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #333; padding-top: 10px; }
          .anonymous { color: #39FF14; font-weight: 700; font-size: 0.85rem; text-transform: lowercase; }
          .timestamp { color: #8A8A8A; font-size: 0.75rem; }
      </style>
  </head>
  <body>
      <div class="container">
          <header>
              <img src="https://z-cdn-media.chatglm.cn/files/d66c8688-642b-427c-8e9d-54bc318229b2.png" alt="AW0 Logo" class="logo-img" onerror="this.src='https://placehold.co/60x60/0A0A0A/39FF14/png?text=AW0'">
              <div class="header-title">AW0 COLLECTIVE</div>
              <div class="header-subtitle">FREEDOM WALL</div>
          </header>

          <div class="welcome">
              NO FILTERS.<br>
              NO LIMITS.<br>
              JUST <span class="highlight">YOUR VOICE</span>.
          </div>

          <div class="post-box">
              <textarea id="post-text" placeholder="Say it. Post it. Let it exist. (Max 150 words)" maxlength="1500"></textarea>
              <div class="post-actions">
                  <span id="word-count" class="word-count">0 / 150 words</span>
                  <button id="post-btn" class="post-btn">+ POST SOMETHING</button>
              </div>
          </div>

          <div class="wall" id="wall">
              ${postsHtml}
          </div>
      </div>

      <script>
          const textarea = document.getElementById('post-text');
          const wordCount = document.getElementById('word-count');
          const postBtn = document.getElementById('post-btn');
          const wall = document.getElementById('wall');

          // Word count logic
          textarea.addEventListener('input', () => {
              let words = textarea.value.trim().split(/\\s+/).filter(word => word.length > 0).length;
              wordCount.innerText = words + ' / 150 words';
              
              if (words > 150) {
                  wordCount.style.color = '#ff4444';
                  postBtn.disabled = true;
              } else {
                  wordCount.style.color = '#8A8A8A';
                  postBtn.disabled = false;
              }
          });

          // Post logic
          postBtn.addEventListener('click', async () => {
              const text = textarea.value.trim();
              if (!text) return;

              try {
                  const response = await fetch('/api/post', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ text })
                  });

                  if (response.ok) {
                      const newPost = await response.json();
                      
                      // Add new post to top of wall
                      const card = document.createElement('div');
                      card.className = 'card';
                      card.innerHTML = \`
                          <p class="post-text">\${newPost.text}</p>
                          <div class="post-meta">
                              <span class="anonymous">anonymous</span>
                              <span class="timestamp">\${newPost.timestamp}</span>
                          </div>
                      \`;
                      wall.prepend(card);
                      
                      textarea.value = '';
                      wordCount.innerText = '0 / 150 words';
                  } else {
                      alert('Post failed. Please check your word count.');
                  }
              } catch (error) {
                  alert('Network error. Please try again.');
              }
          });
      </script>
  </body>
  </html>`);
});

// API to handle new posts
app.post('/api/post', (req, res) => {
    let text = req.body.text.trim();
    
    // 1. Check word limit
    let words = text.split(/\s+/).filter(word => word.length > 0).length;
    if (words > 150) {
        return res.status(400).json({ error: "Exceeded 150 words limit." });
    }

    // 2. Filter profanity
    text = filter.clean(text);

    // 3. Create post object
    const newPost = {
        text: text,
        timestamp: new Date().toLocaleString()
    };

    posts.unshift(newPost); // Add to top of array

    // 4. Check storage limit & Email logic
    if (posts.length >= MAX_POSTS) {
        sendEmailBackup(posts);
        posts = []; // Clear memory after sending email
    }

    res.status(201).json(newPost);
});

// Email function (Requires environment variables in Render)
async function sendEmailBackup(allPosts) {
    const fileContent = allPosts.map(p => `[${p.timestamp}]\n${p.text}\n\n----------------------------------------\n`).join('');
    
    try {
        let transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER, 
                pass: process.env.EMAIL_PASS  
            }
        });

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: 'aw0.0000.0000.0001@gmail.com',
            subject: 'AW0 Freedom Wall - Storage Backup Full',
            text: 'The freedom wall has reached its storage limit. Attached are all the posts.',
            attachments: [
                {
                    filename: 'freedom_wall_posts.txt',
                    content: fileContent
                }
            ]
        });
        console.log('Email backup sent successfully!');
    } catch (error) {
        console.error('Failed to send email backup:', error);
    }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log('AW0 Collective Freedom Wall running on port ' + PORT);
});
