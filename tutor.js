const form = document.getElementById('chat-form');
const input = document.getElementById('chat-input');
const messages = document.getElementById('messages');

const imageButton = document.getElementById('image-button');
const imageInput = document.getElementById('image-input');
const imagePreview = document.getElementById('image-preview');

let conversation = [];
let isThinking = false;
let selectedImage = null;

function addMessage(text, who, image = null) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;

  if (text) {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    div.appendChild(paragraph);
  }

  if (image) {
    const img = document.createElement('img');
    img.src = image;
    img.alt = 'Uploaded study material';
    div.appendChild(img);
  }

  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

// Open the device's image picker.
imageButton.addEventListener('click', () => {
  if (!isThinking) imageInput.click();
});

// Read and preview the selected image.
imageInput.addEventListener('change', () => {
  const file = imageInput.files[0];
  if (!file) return;

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowedTypes.includes(file.type)) {
    alert('Please choose a JPG, PNG, or WEBP image.');
    imageInput.value = '';
    return;
  }

  if (file.size > 4 * 1024 * 1024) {
    alert('Please choose an image smaller than 4MB.');
    imageInput.value = '';
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    selectedImage = reader.result;
    imagePreview.replaceChildren();

    const img = document.createElement('img');
    img.src = selectedImage;
    img.alt = 'Image preview';

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'remove-image-button';
    removeButton.textContent = '×';
    removeButton.setAttribute('aria-label', 'Remove selected image');

    removeButton.addEventListener('click', () => {
      selectedImage = null;
      imageInput.value = '';
      imagePreview.replaceChildren();
    });

    imagePreview.append(img, removeButton);
  };

  reader.readAsDataURL(file);
});

// Send text, an image, or both to the tutor.
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const text = input.value.trim();
  if ((!text && !selectedImage) || isThinking) return;

  isThinking = true;
  const sendButton = form.querySelector('button[type="submit"]');
  sendButton.disabled = true;
  imageButton.disabled = true;

  const uploadedImage = selectedImage;

  addMessage(
    text || 'Please help me study this picture.',
    'user',
    uploadedImage
  );

  if (uploadedImage) {
    conversation.push({
      role: 'user',
      content: [
        {
          type: 'text',
          text: text || 'Please examine this image and help me study it.'
        },
        {
          type: 'image_url',
          image_url: { url: uploadedImage }
        }
      ]
    });
  } else {
    conversation.push({ role: 'user', content: text });
  }

  input.value = '';
  selectedImage = null;
  imageInput.value = '';
  imagePreview.replaceChildren();

  const thinking = addMessage('Thinking...', 'bot');

  try {
    const res = await fetch('https://ridhall.onrender.com/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: conversation })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.reply || 'Server error');

    thinking.textContent = data.reply;
    conversation.push({ role: 'assistant', content: data.reply });

  } catch (err) {
    console.error(err);
    thinking.textContent = 'Error: ' + err.message;
    conversation.pop();

  } finally {
    isThinking = false;
    sendButton.disabled = false;
    imageButton.disabled = false;
    input.focus();
  }
});
