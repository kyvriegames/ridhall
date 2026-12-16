
function updateClock() {
  const now = new Date();

  const day = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  const time = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  document.getElementById('day').textContent = day;
  document.getElementById('time').textContent = time;
}

updateClock();
setInterval(updateClock, 1000);


const nameInput = document.getElementById('student-name');
const gradeInput = document.getElementById('student-grade');
const startButton = document.getElementById('get-started');
const welcomeScreen = document.getElementById('welcome-screen');
const greeting = document.querySelector('.sidebar-name');

const savedName = localStorage.getItem('studentName');
const savedGrade = localStorage.getItem('studentGrade');

if (welcomeScreen) {
  if (savedName && savedGrade) {
    welcomeScreen.hidden = true;
    greeting.textContent = savedName;
  } else {
    welcomeScreen.hidden = false;
  }
}

if (startButton) {
  startButton.addEventListener('click', () => {
    const name = nameInput.value.trim();
    const grade = gradeInput.value;

    if (!name || !grade) {
      alert('Please enter your name and grade!');
      return;
    }

    localStorage.setItem('studentName', name);
    localStorage.setItem('studentGrade', grade);

    if (greeting) {
      greeting.textContent = name;
    }

    if (welcomeScreen) {
      welcomeScreen.hidden = true;
    }
  });
}
