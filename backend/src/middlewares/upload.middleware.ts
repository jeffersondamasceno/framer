import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { RequestHandler } from 'express';
import multer from 'multer';

export const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
];

const MAX_FILE_SIZE_MB = 15;
const MAX_STEP_FILES = 20;

class UnsupportedFileTypeError extends Error {}

const MULTER_ERROR_MESSAGES: Partial<Record<multer.ErrorCode, string>> = {
  LIMIT_FILE_SIZE: `Arquivo muito grande. O limite é de ${MAX_FILE_SIZE_MB} MB por arquivo.`,
  LIMIT_FILE_COUNT: `Envie no máximo 1 imagem principal e ${MAX_STEP_FILES} arquivos de etapas.`,
  LIMIT_UNEXPECTED_FILE: `Envie no máximo 1 imagem principal e ${MAX_STEP_FILES} arquivos de etapas.`,
};

const parseArtworkFiles = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new UnsupportedFileTypeError(
          'Formato de arquivo não suportado. Envie imagens (JPG, PNG, WEBP, GIF) ou vídeos (MP4, WEBM, MOV).'
        )
      );
    }
  },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'stepMedia', maxCount: MAX_STEP_FILES },
]);

export const artworkUpload: RequestHandler = (req, res, next) => {
  parseArtworkFiles(req, res, (error?: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      res.status(400).json({
        message:
          MULTER_ERROR_MESSAGES[error.code] ??
          'Não foi possível processar os arquivos enviados.',
      });
      return;
    }

    if (error instanceof UnsupportedFileTypeError) {
      res.status(400).json({ message: error.message });
      return;
    }

    next(error);
  });
};
