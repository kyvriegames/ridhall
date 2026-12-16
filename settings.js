
const nameInput = document.getElementById('settings-name');
const gradeInput = document.getElementById('settings-grade');
const saveButton = document.getElementById('save-settings');
const saveMessage = document.getElementById('save-message');

const savedName = localStorage.getItem('studentName');
const savedGrade = localStorage.getItem('studentGrade');

// LOAD PROFILE
nameInput.value = savedName || '';
gradeInput.value = savedGrade || '';

// LOAD STUDY PREFERENCES
document.getElementById('activity-interval').value =
  localStorage.getItem('activityInterval') || '30';

document.getElementById('difficulty').value =
  localStorage.getItem('difficulty') || 'Balanced';

// SAVE SETTINGS
saveButton.addEventListener('click', () => {
  const name = nameInput.value.trim();
  const grade = gradeInput.value;

  if (!name || !grade) {
    saveMessage.textContent = 'Please enter your name and grade.';
    return;
  }

  localStorage.setItem('studentName', name);
  localStorage.setItem('studentGrade', grade);

  localStorage.setItem(
    'activityInterval',
    document.getElementById('activity-interval').value
  );

  localStorage.setItem(
    'difficulty',
    document.getElementById('difficulty').value
  );

  saveMessage.textContent = 'Settings saved successfully!';
});
