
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

  addMessage(text, 'user');

  conversation.push({
    role: 'user',
    content: text
  });

  input.value = '';

  const thinking = addMessage('Thinking...', 'bot');

  const button = form.querySelector('button');
  button.disabled = true;

  try {const res = await fetch('https://ridhall.onrender.com/api/tutor', {
  method: 'POST',
  mode: 'cors',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    messages: conversation
  })
});
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: conversation
      })
    });

    const data = await res.text();
console.log('SERVER RESPONSE:', data);

    if (!res.ok) {
      throw new Error(data.reply || 'Something went wrong.');
    }

    thinking.textContent = data.reply;

    conversation.push({
      role: 'assistant',
      content: data.reply
    });

  } catch (err) {
    thinking.textContent = 'Error: ' + err.message;

    conversation.pop();

  } finally {
    isThinking = false;
    button.disabled = false;
    input.focus();
  }
});
