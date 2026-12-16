const form = document.getElementById('chat-form');
const input = document.getElementById('chat-input');
const messages = document.getElementById('messages');

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const div = document.createElement('div');
  div.textContent = input.value;
  messages.appendChild(div);

  input.value = '';
});
