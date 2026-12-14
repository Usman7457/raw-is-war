const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const uploadsDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'raw-is-war-uploads')
  : path.join(__dirname, '..', '..', 'uploads');
const maleUploadsDir = path.join(uploadsDir, 'male');
const femaleUploadsDir = path.join(uploadsDir, 'female');
for (const dir of [uploadsDir, maleUploadsDir, femaleUploadsDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function resolveUploadSubdir(body = {}) {
  const gender = String(body.gender || '').trim().toLowerCase();
  const entityType = String(body.entity_type || '').trim().toLowerCase();
  if (gender === 'female') return 'female';
  if (gender === 'male') return 'male';
  if (entityType === 'superstar') return 'male';
  return '';
}

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.wav',
  '.mp3',
  '.ogg',
]);

const ALLOWED_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mpeg',
  'audio/ogg',
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const subdir = resolveUploadSubdir(req.body);
    const dest = subdir ? path.join(uploadsDir, subdir) : uploadsDir;
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIMES.has(file.mimetype)) {
    const err = new Error('Unsupported file type. Allowed: PNG, JPG, WEBP, SVG, WAV, MP3, OGG.');
    err.statusCode = 400;
    return cb(err);
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

function hasValidSignature(filePath, ext) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
    if (bytesRead < 4) return false;

    if (ext === '.png') {
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    }
    if (ext === '.jpg' || ext === '.jpeg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    if (ext === '.webp') {
      return buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
    }
    if (ext === '.wav') {
      return buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WAVE';
    }
    if (ext === '.ogg') {
      return buf.slice(0, 4).toString('ascii') === 'OggS';
    }
    if (ext === '.mp3') {
      return (
        buf.slice(0, 3).toString('ascii') === 'ID3' ||
        (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
      );
    }
    if (ext === '.svg') {
      const content = fs.readFileSync(filePath, 'utf8');
      return /<svg[\s>]/i.test(content) && !/<script[\s>]|on\w+\s*=/i.test(content);
    }
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

function verifyUploadedFile(req, res, next) {
  if (!req.file) return next();
  const ext = path.extname(req.file.filename).toLowerCase();
  const valid = hasValidSignature(req.file.path, ext);
  if (!valid) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({
      success: false,
      message: 'Uploaded file failed security signature validation.',
    });
  }
  return next();
}

module.exports = {
  uploadSingleMedia: upload.single('file'),
  verifyUploadedFile,
  uploadsDir,
  resolveUploadSubdir,
};
