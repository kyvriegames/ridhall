
const form = document.getElementById('chat-form');
const input = document.getElementById('chat-input');
const messages = document.getElementById('messages');

const imageButton = document.getElementById('image-button');
const imageInput = document.getElementById('image-input');
const imagePreview = document.getElementById('image-preview');

let conversation = [];
let isThinking = false;
let selectedImage = null;

// ==========================================
// MESSAGE DISPLAY
// ==========================================

function addMessage(text, who, image = null) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;

  if (who === 'bot') {
    renderBotMessage(div, text);
  } else {
    div.textContent = text || '';

    if (image) {
      const img = document.createElement('img');
      img.src = image;
      img.alt = 'Uploaded image';
      img.className = 'message-image';
      div.appendChild(img);
    }
  }

  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;

  return div;
}

// ==========================================
// FORMAT AI RESPONSES
// ==========================================

function renderBotMessage(element, text) {
  if (window.marked && window.DOMPurify) {
    const html = marked.parse(text || '');
    element.innerHTML = DOMPurify.sanitize(html);
  } else {
    element.textContent = text || '';
  }

  if (window.MathJax) {
    MathJax.typesetPromise([element]).catch(error => {
      console.error('Math formatting error:', error);
    });
  }

  messages.scrollTop = messages.scrollHeight;
}

// ==========================================
// IMAGE UPLOAD
// ==========================================

if (imageButton && imageInput) {
  imageButton.addEventListener('click', () => {
    if (!isThinking) {
      imageInput.click();
    }
  });

  imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      alert('Please upload a JPG, PNG, or WEBP image.');
      imageInput.value = '';
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      alert('Your image must be smaller than 4MB.');
      imageInput.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      selectedImage = reader.result;

      if (imagePreview) {
        imagePreview.innerHTML = `
          <div class="image-preview-content">
            <img src="${selectedImage}" alt="Image preview">
            <button type="button" id="remove-image">×</button>
          </div>
        `;

        const removeButton = document.getElementById('remove-image');

        removeButton.addEventListener('click', () => {
          selectedImage = null;
          imageInput.value = '';
          imagePreview.innerHTML = '';
        });
      }
    };

    reader.readAsDataURL(file);
  });
}

// ==========================================
// SEND MESSAGE
// ==========================================

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const text = input.value.trim();

  if ((!text && !selectedImage) || isThinking) return;

  isThinking = true;

  const sendButton = form.querySelector('button[type="submit"]');

  if (sendButton) sendButton.disabled = true;
  if (imageButton) imageButton.disabled = true;

  const uploadedImage = selectedImage;

  addMessage(text, 'user', uploadedImage);

  // Build the message for the AI
  let userContent;

  if (uploadedImage) {
    userContent = [];

    if (text) {
      userContent.push({
        type: 'text',
        text: text
      });
    }

    userContent.push({
      type: 'image_url',
      image_url: {
        url: uploadedImage
      }
    });
  } else {
    userContent = text;
  }

  conversation.push({
    role: 'user',
    content: userContent
  });

  input.value = '';
  selectedImage = null;

  if (imageInput) imageInput.value = '';
  if (imagePreview) imagePreview.innerHTML = '';

  const thinking = addMessage('Thinking...', 'bot');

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
      throw new Error(
        data.error || data.reply || 'Something went wrong.'
      );
    }

    if (!data.reply) {
      throw new Error('The tutor did not return a response.');
    }

    // Display formatted AI response
    renderBotMessage(thinking, data.reply);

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

    if (sendButton) sendButton.disabled = false;
    if (imageButton) imageButton.disabled = false;

    messages.scrollTop = messages.scrollHeight;
  }
});
