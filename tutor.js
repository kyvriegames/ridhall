
const form = document.getElementById('chat-form');
const input = document.getElementById('chat-input');
const messages = document.getElementById('messages');

let conversation = [];
let isThinking = false;

function addMessage(text, who) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  div.textContent = text;

  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;

  return div;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const text = input.value.trim();

  if (!text || isThinking) return;

  isThinking = true;

  const button = form.querySelector('button');

  addMessage(text, 'user');

  conversation.push({
    role: 'user',
    content: text
  });

  input.value = '';

  const thinking = addMessage('Thinking...', 'bot');

  if (button) button.disabled = true;

  try {
    const res = await fetch('https://ridhall.onrender.com/api/tutor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: conversation
      })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || data.reply || 'Server error');
    }

    thinking.textContent = data.reply;

    conversation.push({
      role: 'assistant',
      content: data.reply
    });

  } catch (err) {
    console.error(err);
    thinking.textContent = 'Error: ' + err.message;
    conversation.pop();

  } finally {
    isThinking = false;
    if (button) button.disabled = false;
  }
});
