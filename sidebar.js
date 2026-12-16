
const savedName = localStorage.getItem('studentName');
const savedGrade = localStorage.getItem('studentGrade');

const nameElement = document.getElementById('student-greeting');
const gradeElement = document.getElementById('sidebar-student-grade');
const avatar = document.getElementById('profile-avatar');

if (savedName) {
  if (nameElement) nameElement.textContent = savedName;
  if (avatar) avatar.textContent = savedName.charAt(0).toUpperCase();
}

if (savedGrade && gradeElement) {
  gradeElement.textContent = savedGrade;
}
