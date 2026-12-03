import express from 'express';
import cors from 'cors';
import { initDB } from './db.js';

const app = express();
const PORT = process.env.PORT || 3000;

const corsOptions = process.env.CORS_ORIGIN
  ? { origin: process.env.CORS_ORIGIN.split(',').map((o) => o.trim()) }
  : undefined;

app.use(cors(corsOptions));
app.use(express.json());

const db = await initDB();

const parseNoteId = (rawId) => {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const validateNotePayload = (body) => {
  const { title, content } = body ?? {};
  if (
    typeof title !== 'string' ||
    typeof content !== 'string' ||
    !title.trim() ||
    !content.trim()
  ) {
    return null;
  }
  return { title: title.trim(), content: content.trim() };
};

// Root info route
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Notes Manager API',
    endpoints: ['/api/health', '/api/notes'],
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// READ all notes
app.get('/api/notes', async (req, res) => {
  try {
    const notes = await db.all('SELECT * FROM notes ORDER BY updated_at DESC, id DESC');
    res.json(notes);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// READ single note
app.get('/api/notes/:id', async (req, res) => {
  const id = parseNoteId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid note ID' });

  try {
    const note = await db.get('SELECT * FROM notes WHERE id = ?', [id]);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch note' });
  }
});

// CREATE a note
app.post('/api/notes', async (req, res) => {
  const payload = validateNotePayload(req.body);
  if (!payload) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  try {
    const result = await db.run(
      'INSERT INTO notes (title, content) VALUES (?, ?)',
      [payload.title, payload.content]
    );
    const newNote = await db.get('SELECT * FROM notes WHERE id = ?', [result.lastID]);
    res.status(201).json(newNote);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// UPDATE a note
app.put('/api/notes/:id', async (req, res) => {
  const id = parseNoteId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid note ID' });

  const payload = validateNotePayload(req.body);
  if (!payload) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  try {
    const result = await db.run(
      'UPDATE notes SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [payload.title, payload.content, id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Note not found' });

    const updatedNote = await db.get('SELECT * FROM notes WHERE id = ?', [id]);
    res.json(updatedNote);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// DELETE a note
app.delete('/api/notes/:id', async (req, res) => {
  const id = parseNoteId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid note ID' });

  try {
    const result = await db.run('DELETE FROM notes WHERE id = ?', [id]);
    if (result.changes === 0) return res.status(404).json({ error: 'Note not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

// Handle malformed JSON payloads cleanly
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  next(err);
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});