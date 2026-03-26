const Note = require("../models/Note");

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

const callGroq = async (messages) => {
  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || "Groq API error");
  }

  const data = await response.json();
  return data.choices[0].message.content;
};

// @desc    Summarize a note
// @route   POST /api/ai/summarize
const summarizeNote = async (req, res) => {
  const { noteId } = req.body;

  try {
    const note = await Note.findById(noteId);
    if (!note) return res.status(404).json({ message: "Note not found" });
    if (note.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const summary = await callGroq([
      {
        role: "system",
        content:
          "You are a helpful assistant. Summarize the given note content in 2-4 concise bullet points. Be clear and brief.",
      },
      {
        role: "user",
        content: `Note Title: ${note.title}\n\nNote Content:\n${note.content}`,
      },
    ]);

    // Save summary to note
    note.summary = summary;
    await note.save();

    res.json({ summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Fix grammar of a note
// @route   POST /api/ai/grammar
const fixGrammar = async (req, res) => {
  const { text } = req.body;

  try {
    const corrected = await callGroq([
      {
        role: "system",
        content:
          "You are a grammar correction assistant. Fix all grammar, spelling, and punctuation errors in the given text. Return only the corrected text, nothing else.",
      },
      {
        role: "user",
        content: text,
      },
    ]);

    res.json({ corrected });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Chat with all user notes as context
// @route   POST /api/ai/chat
const chatWithNotes = async (req, res) => {
  const { question, history } = req.body;

  try {
    // Fetch all notes for context
    const notes = await Note.find({ user: req.user._id });

    if (notes.length === 0) {
      return res.json({
        answer: "You don't have any notes yet. Create some notes first!",
      });
    }

    const notesContext = notes
      .map((n, i) => `Note ${i + 1} - "${n.title}":\n${n.content}`)
      .join("\n\n---\n\n");

    const messages = [
      {
        role: "system",
        content: `You are a helpful assistant that answers questions based on the user's personal notes. Here are all the user's notes:\n\n${notesContext}\n\nAnswer questions based only on these notes. If the answer isn't in the notes, say so clearly.`,
      },
      ...(history || []),
      { role: "user", content: question },
    ];

    const answer = await callGroq(messages);
    res.json({ answer });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { summarizeNote, fixGrammar, chatWithNotes };
