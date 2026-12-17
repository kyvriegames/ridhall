
const savedName = localStorage.getItem('studentName');
const savedGrade = localStorage.getItem('studentGrade');

const greeting = document.getElementById('student-greeting');
const gradeElement = document.getElementById('sidebar-student-grade');
const welcome = document.getElementById('study-welcome');
const date = document.getElementById('study-date');
const avatar = document.getElementById('profile-avatar');

if (savedName) {
  greeting.textContent = savedName;
  welcome.textContent = `Welcome back, ${savedName}! Ready to learn?`;
  avatar.textContent = savedName.charAt(0).toUpperCase();
}

if (savedGrade) {
  gradeElement.textContent = savedGrade;
}

date.textContent = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric'
});

const panels = {
  practice: document.getElementById('practice-panel'),
  quiz: document.getElementById('quiz-panel'),
  flashcards: document.getElementById('flashcards-panel'),
  lesson: document.getElementById('lesson-panel')
};

function openActivity(activity) {
  Object.values(panels).forEach(panel => {
    panel.hidden = true;
  });

  panels[activity].hidden = false;
  panels[activity].scrollIntoView({ behavior: 'smooth' });
}

document.querySelectorAll('[data-activity]').forEach(button => {
  button.addEventListener('click', () => {
    openActivity(button.dataset.activity);
  });
});

document.getElementById('daily-challenge-btn').addEventListener('click', () => {
  openActivity('quiz');
});

// SHARED HELPERS

async function requestContent(endpoint, subject) {
  const grade = localStorage.getItem('studentGrade');

  if (!grade) {
    throw new Error('Please set your grade in Settings first.');
  }

  const response = await fetch(`https://ridhall.onrender.com${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ grade, subject })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong.');
  }

  return data;
}

function recordActivity(name) {
  const completed = Number(localStorage.getItem('practiceCompleted') || 0);
  localStorage.setItem('practiceCompleted', completed + 1);

  const activityStatus = document.getElementById('activity-status');
  activityStatus.textContent = `You've completed ${completed + 1} study activities. Last activity: ${name}.`;
}

// PRACTICE QUESTIONS

const practiceButton = document.getElementById('generate-practice');
const practiceSubject = document.getElementById('practice-subject');
const practiceStatus = document.getElementById('practice-status');
const practiceQuestionsContainer = document.getElementById('practice-questions');
const checkPractice = document.getElementById('check-practice');
const practiceResults = document.getElementById('practice-results');

let practiceQuestions = [];

practiceButton.addEventListener('click', async () => {
  practiceButton.disabled = true;
  checkPractice.hidden = true;
  practiceQuestionsContainer.innerHTML = '';
  practiceResults.textContent = '';
  practiceStatus.textContent = 'Creating your questions...';

  try {
    const data = await requestContent('/api/practice', practiceSubject.value);
    practiceQuestions = data.questions;

    renderQuestions(practiceQuestions, practiceQuestionsContainer, 'practice');

    practiceStatus.textContent = 'Your questions are ready!';
    checkPractice.hidden = false;
    checkPractice.disabled = false;

  } catch (error) {
    practiceStatus.textContent = error.message;
  } finally {
    practiceButton.disabled = false;
  }
});

function renderQuestions(questions, container, prefix) {
  container.innerHTML = '';

  questions.forEach((question, index) => {
    const card = document.createElement('article');
    card.className = 'practice-question';

    const heading = document.createElement('h3');
    heading.textContent = `${index + 1}. ${question.question}`;
    card.appendChild(heading);

    question.choices.forEach((choice, choiceIndex) => {
      const label = document.createElement('label');
      label.className = 'practice-choice';

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = `${prefix}-${index}`;
      radio.value = choiceIndex;

      const text = document.createElement('span');
      text.textContent = choice;

      label.append(radio, text);
      card.appendChild(label);
    });

    container.appendChild(card);
  });
}

function gradeQuestions(questions, container, prefix, results, button, activityName) {
  let score = 0;

  questions.forEach((question, index) => {
    const selected = document.querySelector(
      `input[name="${prefix}-${index}"]:checked`
    );

    const feedback = document.createElement('p');
    const card = container.children[index];

    if (selected && Number(selected.value) === question.answer) {
      score++;
      feedback.textContent = `Correct! ${question.explanation}`;
      feedback.className = 'correct-feedback';
    } else {
      feedback.textContent =
        `Correct answer: ${question.choices[question.answer]}. ${question.explanation}`;
      feedback.className = 'incorrect-feedback';
    }

    card.appendChild(feedback);
  });

  results.textContent = `You scored ${score} out of ${questions.length}!`;
  button.disabled = true;
  recordActivity(activityName);
}

checkPractice.addEventListener('click', () => {
  gradeQuestions(
    practiceQuestions,
    practiceQuestionsContainer,
    'practice',
    practiceResults,
    checkPractice,
    'Practice Questions'
  );
});

// QUICK QUIZZES

const quizButton = document.getElementById('generate-quiz');
const quizStatus = document.getElementById('quiz-status');
const quizQuestionsContainer = document.getElementById('quiz-questions');
const checkQuiz = document.getElementById('check-quiz');
const quizResults = document.getElementById('quiz-results');

let quizQuestions = [];

quizButton.addEventListener('click', async () => {
  quizButton.disabled = true;
  checkQuiz.hidden = true;
  quizQuestionsContainer.innerHTML = '';
  quizResults.textContent = '';
  quizStatus.textContent = 'Building your quiz...';

  try {
    const data = await requestContent(
      '/api/quiz',
      document.getElementById('quiz-subject').value
    );

    quizQuestions = data.questions;
    renderQuestions(quizQuestions, quizQuestionsContainer, 'quiz');

    quizStatus.textContent = 'Your quiz is ready!';
    checkQuiz.hidden = false;
    checkQuiz.disabled = false;

  } catch (error) {
    quizStatus.textContent = error.message;
  } finally {
    quizButton.disabled = false;
  }
});

checkQuiz.addEventListener('click', () => {
  gradeQuestions(
    quizQuestions,
    quizQuestionsContainer,
    'quiz',
    quizResults,
    checkQuiz,
    'Quick Quiz'
  );
});

// FLASHCARDS

const flashcardsButton = document.getElementById('generate-flashcards');
const flashcardsStatus = document.getElementById('flashcards-status');
const flashcardStage = document.getElementById('flashcard-stage');
const flashcardCard = document.getElementById('flashcard-card');

let flashcards = [];
let currentFlashcard = 0;
let showingAnswer = false;

flashcardsButton.addEventListener('click', async () => {
  flashcardsButton.disabled = true;
  flashcardStage.hidden = true;
  flashcardsStatus.textContent = 'Creating your flashcards...';

  try {
    const data = await requestContent(
      '/api/flashcards',
      document.getElementById('flashcards-subject').value
    );

    flashcards = data.cards;
    currentFlashcard = 0;
    showingAnswer = false;

    renderFlashcard();
    flashcardStage.hidden = false;
    flashcardsStatus.textContent = `${flashcards.length} flashcards created!`;

  } catch (error) {
    flashcardsStatus.textContent = error.message;
  } finally {
    flashcardsButton.disabled = false;
  }
});

function renderFlashcard() {
  const card = flashcards[currentFlashcard];

  document.getElementById('flashcard-label').textContent =
    showingAnswer ? 'ANSWER' : 'QUESTION';

  document.getElementById('flashcard-text').textContent =
    showingAnswer ? card.back : card.front;

  document.getElementById('flashcard-hint').textContent =
    showingAnswer ? 'Click to see the question again.' : 'Click to reveal the answer.';

  document.getElementById('flashcard-counter').textContent =
    `${currentFlashcard + 1} / ${flashcards.length}`;
}

flashcardCard.addEventListener('click', () => {
  showingAnswer = !showingAnswer;
  renderFlashcard();
});

document.getElementById('flashcard-next').addEventListener('click', () => {
  if (currentFlashcard < flashcards.length - 1) {
    currentFlashcard++;
    showingAnswer = false;
    renderFlashcard();
  } else {
    recordActivity('Flashcards');
    flashcardsStatus.textContent = 'You finished your flashcards!';
  }
});

document.getElementById('flashcard-prev').addEventListener('click', () => {
  if (currentFlashcard > 0) {
    currentFlashcard--;
    showingAnswer = false;
    renderFlashcard();
  }
});

// MINI LESSONS

const lessonButton = document.getElementById('generate-lesson');
const lessonStatus = document.getElementById('lesson-status');
const lessonContent = document.getElementById('lesson-content');

lessonButton.addEventListener('click', async () => {
  lessonButton.disabled = true;
  lessonContent.innerHTML = '';
  lessonStatus.textContent = 'Preparing your lesson...';

  try {
    const lesson = await requestContent(
      '/api/lesson',
      document.getElementById('lesson-subject').value
    );

    const title = document.createElement('h2');
    title.textContent = lesson.title;
    lessonContent.appendChild(title);

    const intro = document.createElement('p');
    intro.textContent = lesson.introduction;
    lessonContent.appendChild(intro);

    lesson.sections.forEach(section => {
      const article = document.createElement('article');
      article.className = 'lesson-section';

      const heading = document.createElement('h3');
      heading.textContent = section.heading;

      const paragraph = document.createElement('p');
      paragraph.textContent = section.content;

      article.append(heading, paragraph);
      lessonContent.appendChild(article);
    });

    const example = document.createElement('article');
    example.className = 'lesson-section';

    const exampleHeading = document.createElement('h3');
    exampleHeading.textContent = 'Example';

    const exampleText = document.createElement('p');
    exampleText.textContent = lesson.example;

    example.append(exampleHeading, exampleText);
    lessonContent.appendChild(example);

    const questionHeading = document.createElement('h3');
    questionHeading.textContent = lesson.question;
    lessonContent.appendChild(questionHeading);

    lesson.choices.forEach((choice, index) => {
      const label = document.createElement('label');
      label.className = 'practice-choice';

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'lesson-answer';
      radio.value = index;

      const text = document.createElement('span');
      text.textContent = choice;

      label.append(radio, text);
      lessonContent.appendChild(label);
    });

    const checkLesson = document.createElement('button');
    checkLesson.textContent = 'Check Answer';
    lessonContent.appendChild(checkLesson);

    const feedback = document.createElement('p');
    lessonContent.appendChild(feedback);

    checkLesson.addEventListener('click', () => {
      const selected = document.querySelector('input[name="lesson-answer"]:checked');

      if (!selected) {
        feedback.textContent = 'Choose an answer first.';
        return;
      }

      if (Number(selected.value) === lesson.answer) {
        feedback.textContent = `Correct! ${lesson.explanation}`;
        feedback.className = 'correct-feedback';
      } else {
        feedback.textContent =
          `Not quite. The correct answer is ${lesson.choices[lesson.answer]}. ${lesson.explanation}`;
        feedback.className = 'incorrect-feedback';
      }

      checkLesson.disabled = true;
      recordActivity('Mini Lesson');
    });

    lessonStatus.textContent = 'Your lesson is ready!';

  } catch (error) {
    lessonStatus.textContent = error.message;
  } finally {
    lessonButton.disabled = false;
  }
});

// AI QUESTION GENERATOR

const generatorForm = document.getElementById('generator-form');
const topicInput = document.getElementById('learning-topic');
const questionCount = document.getElementById('question-count');
const difficulty = document.getElementById('question-difficulty');
const generatedQuestions = document.getElementById('generated-questions');

generatorForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const topic = topicInput.value.trim();
  const count = Number(questionCount.value);
  const level = difficulty.value;

  if (!topic) {
    generatedQuestions.textContent = 'Enter a topic first!';
    return;
  }

  generatedQuestions.textContent = 'Generating your questions...';

  const submitButton = generatorForm.querySelector('button[type="submit"]');

  if (submitButton) {
    submitButton.disabled = true;
  }

  try {
    const response = await fetch(
      'https://ridhall.onrender.com/api/generate-questions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          topic: topic,
          count: count,
          difficulty: level
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Generation failed.');
    }

    if (!Array.isArray(data.questions)) {
      throw new Error('The server did not return a valid question list.');
    }

    generatedQuestions.innerHTML = '';

    data.questions.forEach((question, index) => {
      const card = document.createElement('article');
      card.className = 'practice-question';

      const heading = document.createElement('h3');
      heading.textContent = `${index + 1}. ${question.question}`;
      card.appendChild(heading);

      question.choices.forEach((choice, choiceIndex) => {
        const label = document.createElement('label');
        label.className = 'practice-choice';

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `generated-${index}`;
        radio.value = choiceIndex;

        const text = document.createElement('span');
        text.textContent = choice;

        label.append(radio, text);
        card.appendChild(label);
      });

      generatedQuestions.appendChild(card);
    });

    const checkButton = document.createElement('button');
    checkButton.textContent = 'Check Answers';
    checkButton.type = 'button';
    generatedQuestions.appendChild(checkButton);

    const results = document.createElement('p');
    generatedQuestions.appendChild(results);

    checkButton.addEventListener('click', () => {
      let score = 0;

      data.questions.forEach((question, index) => {
        const selected = generatedQuestions.querySelector(
          `input[name="generated-${index}"]:checked`
        );

        const feedback = document.createElement('p');
        const card = generatedQuestions.querySelectorAll('.practice-question')[index];

        if (selected && Number(selected.value) === question.answer) {
          score++;
          feedback.textContent = `Correct! ${question.explanation}`;
          feedback.className = 'correct-feedback';
        } else {
          feedback.textContent =
            `Correct answer: ${question.choices[question.answer]}. ${question.explanation}`;
          feedback.className = 'incorrect-feedback';
        }

        card.appendChild(feedback);
      });

      results.textContent = `You scored ${score} out of ${data.questions.length}!`;
      checkButton.disabled = true;
      recordActivity('AI Generated Questions');
    });

  } catch (error) {
    generatedQuestions.textContent = 'Something went wrong: ' + error.message;
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
    }
  }
});
