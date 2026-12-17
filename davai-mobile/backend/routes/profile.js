const express = require('express');
const multer  = require('multer');
const jwt     = require('jsonwebtoken');
const path    = require('path');
const fs      = require('fs');
const db      = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const DATA_DIR   = process.env.DATA_DIR || (fs.existsSync('/app/data') ? '/app/data' : path.join(__dirname, '..', 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads', 'profile');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const kind = req.params.kind === 'banner' ? 'banner' : 'avatar';
    const ext = (path.extname(file.originalname) || '.jpg').toLowerCase().replace(/[^a-z0-9.]/g, '') || '.jpg';
    cb(null, `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/i.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files are allowed.'));
  },
});

function getOptionalUserId(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    return payload && payload.id ? payload.id : null;
  } catch {
    return null;
  }
}

// GET /api/profile — returns current authenticated user's avatar & banner URLs
router.get('/', (req, res) => {
  const userId = getOptionalUserId(req);
  if (!userId) return res.status(401).json({ error: 'Authentication required.' });
  const row = db.prepare('SELECT avatar_url, banner_url FROM users WHERE id = ?').get(userId);
  if (!row) return res.status(404).json({ error: 'User not found.' });
  res.json({ ok: true, avatar: row.avatar_url || null, banner: row.banner_url || null });
});

// POST /api/profile/:kind (avatar | banner)
router.post('/:kind', (req, res) => {
  const kind = req.params.kind === 'banner' ? 'banner' : (req.params.kind === 'avatar' ? 'avatar' : null);
  if (!kind) return res.status(400).json({ error: 'Invalid profile media kind. Use avatar or banner.' });

  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Upload failed.' });
    if (!req.file) return res.status(400).json({ error: 'No image uploaded.' });

    const url = `/uploads/profile/${req.file.filename}`;
    const userId = getOptionalUserId(req);
    if (userId) {
      const col = kind === 'banner' ? 'banner_url' : 'avatar_url';
      try {
        db.prepare(`UPDATE users SET ${col} = ? WHERE id = ?`).run(url, userId);
      } catch (e) {
        console.error('[profile] DB update failed:', e.message);
      }
    }

    res.json({ ok: true, kind, url });
  });
});

// DELETE /api/profile/:kind (avatar | banner)
router.delete('/:kind', (req, res) => {
  const kind = req.params.kind === 'banner' ? 'banner' : (req.params.kind === 'avatar' ? 'avatar' : null);
  if (!kind) return res.status(400).json({ error: 'Invalid profile media kind.' });
  const userId = getOptionalUserId(req);
  if (userId) {
    const col = kind === 'banner' ? 'banner_url' : 'avatar_url';
    try {
      db.prepare(`UPDATE users SET ${col} = NULL WHERE id = ?`).run(userId);
    } catch (_) {}
  }
  res.json({ ok: true, kind, url: null });
});

module.exports = router;
