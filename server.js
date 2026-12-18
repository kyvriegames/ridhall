import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();

app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '8mb' }));
app.use(express.static('.'));

// SERVER STATUS
console.log('Key loaded:', process.env.GROQ_API_KEY ? 'yes' : 'NO');
console.log('SERVER VERSION: RIDHALL GENERATOR 001');

// ==========================================
// AI TUTOR
// ==========================================

app.post('/api/tutor', async (req, res) => {
  try {
    const messages = Array.isArray(req.body.messages)
      ? req.body.messages.slice(-20)
      : [];

    if (!messages.length) {
      return res.status(400).json({
        reply: 'Please enter a question or upload a picture.'
      });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        reply: 'Missing Groq API key. Check your Render environment variables.'
      });
    }

    let imageCount = 0;

    const cleanMessages = messages
      .filter(message =>
        message && ['user', 'assistant'].includes(message.role)
      )
      .map(message => {
        if (typeof message.content === 'string') {
          return {
            role: message.role,
            content: message.content.slice(0, 12000)
          };
        }

        if (!Array.isArray(message.content)) return null;

        const parts = message.content
          .filter(part => {
            if (part?.type === 'text') {
              return typeof part.text === 'string';
            }

            if (part?.type === 'image_url') {
              const url = part.image_url?.url;
              return typeof url === 'string' &&
                /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(url) &&
                url.length <= 6000000;
            }

            return false;
          })
          .map(part => {
            if (part.type === 'image_url') {
              imageCount++;
              return {
                type: 'image_url',
                image_url: { url: part.image_url.url }
              };
            }

            return {
              type: 'text',
              text: part.text.slice(0, 12000)
            };
          });

        return { role: message.role, content: parts };
      })
      .filter(Boolean);

    if (!cleanMessages.length) {
      return res.status(400).json({
        reply: 'Please send a question or a supported image.'
      });
    }

    // Keep no more than 3 images in a request.
    let imagesToRemove = Math.max(0, imageCount - 3);

    for (const message of cleanMessages) {
      if (!Array.isArray(message.content) || imagesToRemove === 0) continue;

      message.content = message.content.filter(part => {
        if (part.type === 'image_url' && imagesToRemove > 0) {
          imagesToRemove--;
          return false;
        }
        return true;
      });
    }

    console.log('CONNECTING TO GROQ VISION API');
    console.log('Messages:', cleanMessages.length);
    console.log('Images:', Math.min(imageCount, 3));

    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'qwen/qwen3.8-27b',
          messages: [
            {
              role: 'system',
              content: `You are RidHall, an intelligent, friendly school study tutor.

Help students with:
- Mathematics
- Science
- English
- History
- Geography
- Computer Science

You can understand uploaded pictures, worksheets, handwritten notes,
diagrams and textbook pages.

When a student uploads an image:
- Carefully examine the image.
- Read visible text and questions.
- Explain what the material means.
- Help solve problems step by step.
- Point out anything that is unclear or unreadable.
- Never pretend you can read something you cannot see.

Explain answers clearly.
Use examples when helpful.
Adapt explanations to the student's level.
Encourage learning and understanding.
Be patient and supportive.`
            },
            ...cleanMessages
          ],
          temperature: 0.7,
          max_tokens: 1500
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('GROQ TUTOR API ERROR:', data);
      return res.status(response.status).json({
        reply: data.error?.message || 'The AI request failed.'
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    if (!reply) {
      return res.status(502).json({
        reply: 'The AI returned an empty response.'
      });
    }

    console.log('AI TUTOR RESPONSE RECEIVED');
    return res.json({ reply });

  } catch (err) {
    console.error('TUTOR SERVER ERROR:', err);
    return res.status(500).json({
      reply: 'Something went wrong connecting to the AI.'
    });
  }
});


// ==========================================
// PRACTICE QUESTIONS
// ==========================================

app.post('/api/practice', async (req, res) => {
  try {
    console.log('PRACTICE ENDPOINT REACHED');

    const { grade, subject } = req.body;

    const allowedSubjects = [
      'Math',
      'Science',
      'English',
      'History',
      'Geography',
      'Computer Science'
    ];

    if (!grade || !subject || !allowedSubjects.includes(subject)) {
      return res.status(400).json({
        error: 'Please provide a valid grade and subject.'
      });
    }

    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-20b',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: `You are RidHall, an educational question generator.
Create exactly 5 original multiple-choice questions.
Match the difficulty and vocabulary to the student's grade.
Each question must have 4 answer choices.
Include the correct answer and a short explanation.
Return ONLY valid JSON in this format:
{
  "questions": [
    {
      "question": "Question text",
      "choices": ["A", "B", "C", "D"],
      "answer": 0,
      "explanation": "Explanation"
    }
  ]
}
The answer must be the zero-based index of the correct choice.`
            },
            {
              role: 'user',
              content: `Create 5 ${subject} questions for a student in ${grade}.`
            }
          ],
          temperature: 0.8,
          max_tokens: 1800
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('PRACTICE API ERROR:', data);
      return res.status(500).json({
        error: 'Could not generate questions.'
      });
    }

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('Groq returned an empty response.');
    }

    const cleaned = content
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const result = JSON.parse(cleaned);

    if (
      !Array.isArray(result.questions) ||
      result.questions.length !== 5 ||
      !result.questions.every(q =>
        typeof q.question === 'string' &&
        Array.isArray(q.choices) &&
        q.choices.length === 4 &&
        Number.isInteger(q.answer) &&
        q.answer >= 0 &&
        q.answer < 4 &&
        typeof q.explanation === 'string'
      )
    ) {
      throw new Error('Invalid question format.');
    }

    res.json(result);

  } catch (error) {
    console.error('PRACTICE ERROR:', error);

    res.status(500).json({
      error: 'Something went wrong generating your questions.'
    });
  }
});


// ==========================================
// REUSABLE GROQ STUDY CONTENT FUNCTION
// ==========================================

async function generateStudyContent(systemPrompt, userPrompt, maxTokens = 1800) {
  const response = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: userPrompt
          }
        ],
        temperature: 0.7,
        max_tokens: maxTokens
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error('STUDY CONTENT API ERROR:', data);
    throw new Error('Groq could not generate the study content.');
  }

  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error('Groq returned an empty response.');
  }

  return JSON.parse(
    content.replace(/```json/gi, '').replace(/```/g, '').trim()
  );
}


// ==========================================
// QUICK QUIZZES
// ==========================================

app.post('/api/quiz', async (req, res) => {
  try {
    const { grade, subject } = req.body;

    if (!grade || !subject) {
      return res.status(400).json({
        error: 'Please provide your grade and subject.'
      });
    }

    const result = await generateStudyContent(
      `You are RidHall's quiz generator.
Create exactly 5 multiple-choice quiz questions.
Each question must have 4 choices.
Include the correct zero-based answer index and an explanation.
Match the student's grade.
Return JSON with this structure:
{
  "questions": [
    {
      "question": "Question",
      "choices": ["A", "B", "C", "D"],
      "answer": 0,
      "explanation": "Explanation"
    }
  ]
}`,
      `Create a quick ${subject} quiz for a student in ${grade}.`
    );

    if (
      !Array.isArray(result.questions) ||
      result.questions.length !== 5 ||
      !result.questions.every(q =>
        typeof q.question === 'string' &&
        Array.isArray(q.choices) &&
        q.choices.length === 4 &&
        Number.isInteger(q.answer) &&
        q.answer >= 0 &&
        q.answer < 4 &&
        typeof q.explanation === 'string'
      )
    ) {
      throw new Error('Invalid quiz format.');
    }

    res.json(result);

  } catch (error) {
    console.error('QUIZ ERROR:', error);

    res.status(500).json({
      error: 'Could not generate your quiz.'
    });
  }
});


// ==========================================
// FLASHCARDS
// ==========================================

app.post('/api/flashcards', async (req, res) => {
  try {
    const { grade, subject } = req.body;

    if (!grade || !subject) {
      return res.status(400).json({
        error: 'Please provide your grade and subject.'
      });
    }

    const result = await generateStudyContent(
      `You are RidHall's flashcard generator.
Create exactly 8 useful educational flashcards.
Each card must have a short front and an informative back.
Match the student's grade.
Return JSON with this structure:
{
  "cards": [
    {
      "front": "Term or question",
      "back": "Definition or answer"
    }
  ]
}`,
      `Create 8 ${subject} flashcards for a student in ${grade}.`
    );

    if (
      !Array.isArray(result.cards) ||
      result.cards.length !== 8 ||
      !result.cards.every(card =>
        typeof card.front === 'string' &&
        typeof card.back === 'string'
      )
    ) {
      throw new Error('Invalid flashcard format.');
    }

    res.json(result);

  } catch (error) {
    console.error('FLASHCARD ERROR:', error);

    res.status(500).json({
      error: 'Could not generate your flashcards.'
    });
  }
});


// ==========================================
// MINI LESSONS
// ==========================================

app.post('/api/lesson', async (req, res) => {
  try {
    const { grade, subject } = req.body;

    if (!grade || !subject) {
      return res.status(400).json({
        error: 'Please provide your grade and subject.'
      });
    }

    const result = await generateStudyContent(
      `You are RidHall's mini lesson teacher.
Create one short, clear educational lesson.
Use age-appropriate language.
Include an introduction, 3 lesson sections, an example,
and one multiple-choice knowledge check.
Return JSON with this structure:
{
  "title": "Lesson title",
  "introduction": "Short introduction",
  "sections": [
    {
      "heading": "Section heading",
      "content": "Explanation"
    }
  ],
  "example": "A helpful example",
  "question": "Knowledge check question",
  "choices": ["A", "B", "C", "D"],
  "answer": 0,
  "explanation": "Why this answer is correct"
}`,
      `Create a mini lesson about an appropriate ${subject} topic for a student in ${grade}.`
    );

    if (
      typeof result.title !== 'string' ||
      typeof result.introduction !== 'string' ||
      !Array.isArray(result.sections) ||
      result.sections.length !== 3 ||
      typeof result.example !== 'string' ||
      typeof result.question !== 'string' ||
      !Array.isArray(result.choices) ||
      result.choices.length !== 4 ||
      !Number.isInteger(result.answer) ||
      result.answer < 0 ||
      result.answer > 3 ||
      typeof result.explanation !== 'string'
    ) {
      throw new Error('Invalid lesson format.');
    }

    res.json(result);

  } catch (error) {
    console.error('LESSON ERROR:', error);

    res.status(500).json({
      error: 'Could not generate your mini lesson.'
    });
  }
});


// ==========================================
// CUSTOM QUESTION GENERATOR
// ==========================================

app.post('/api/generate-questions', async (req, res) => {
  try {
    const { topic, count, difficulty } = req.body;

    const questionCount = Number(count);

    if (
      typeof topic !== 'string' ||
      !topic.trim() ||
      topic.trim().length > 200 ||
      ![5, 10, 15].includes(questionCount) ||
      !['Easy', 'Medium', 'Hard'].includes(difficulty)
    ) {
      return res.status(400).json({
        error: 'Please provide a valid topic and settings.'
      });
    }

    console.log('CUSTOM GENERATOR STARTED:', topic);

    const result = await generateStudyContent(
      `You are RidHall's custom question generator.

Create exactly ${questionCount} original multiple-choice questions.

Topic: ${topic}
Difficulty: ${difficulty}

Rules:
- Each question must have exactly 4 choices.
- Questions must be relevant to the requested topic.
- Match the selected difficulty.
- Include the correct answer.
- Include a short explanation.
- Use clear, educational language.
- Do not make up facts.
- Return ONLY valid JSON.

Format:
{
  "questions": [
    {
      "question": "Question text",
      "choices": ["A", "B", "C", "D"],
      "answer": 0,
      "explanation": "Explanation"
    }
  ]
}

The answer must be the zero-based index of the correct choice.`,
      `Generate ${questionCount} ${difficulty} multiple-choice questions about: ${topic}`,
      3500
    );

    if (
      !Array.isArray(result.questions) ||
      result.questions.length !== questionCount ||
      !result.questions.every(q =>
        typeof q.question === 'string' &&
        Array.isArray(q.choices) &&
        q.choices.length === 4 &&
        q.choices.every(choice => typeof choice === 'string') &&
        Number.isInteger(q.answer) &&
        q.answer >= 0 &&
        q.answer < 4 &&
        typeof q.explanation === 'string'
      )
    ) {
      throw new Error('Invalid question format.');
    }

    console.log('CUSTOM QUESTIONS GENERATED');

    res.json(result);

  } catch (error) {
    console.error('GENERATOR ERROR:', error);

    res.status(500).json({
      error: 'Could not generate your questions.'
    });
  }
});


// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Running on port ${PORT}`);
});
