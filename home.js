const homeName = document.getElementById('home-name');
const homeGrade = document.getElementById('home-grade');
const practiceCount = document.getElementById('home-practice-count');

const name = localStorage.getItem('studentName');
const grade = localStorage.getItem('studentGrade');
const completed = localStorage.getItem('practiceCompleted') || 0;

if (name) {
  homeName.textContent = name;
}

if (grade) {
  homeGrade.textContent = grade;
}

practiceCount.textContent = completed;