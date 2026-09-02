import { Router } from 'express';
import { authMiddleware } from '../auth.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = Router();

// Upload directory
const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const projectDir = path.join(UPLOADS_DIR, req.params.projectId || 'general');
        const folder = req.query.folder || 'site';
        const fullPath = path.join(projectDir, folder);
        if (!fs.existsSync(fullPath)) {
            fs.mkdirSync(fullPath, { recursive: true });
        }
        cb(null, fullPath);
    },
    filename: (req, file, cb) => {
        // Sanitize filename
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext)
            .replace(/[^a-zA-Z0-9_-]/g, '_')
            .substring(0, 100);
        const uniqueName = `${Date.now()}_${name}${ext}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|gif|webp|svg|mp4|webm|pdf/;
        const ext = allowed.test(path.extname(file.originalname).toLowerCase());
        const mime = allowed.test(file.mimetype);
        if (ext || mime) cb(null, true);
        else cb(new Error('Tipo de arquivo não suportado'));
    }
});

// POST /api/media/upload/:projectId
router.post('/upload/:projectId', authMiddleware, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    }

    const folder = req.query.folder || 'site';
    const relativePath = `${req.params.projectId}/${folder}/${req.file.filename}`;

    res.json({
        data: {
            name: req.file.filename,
            fullPath: relativePath,
            url: `/uploads/${relativePath}`
        }
    });
});

// GET /api/media/list/:projectId?folder=site
router.get('/list/:projectId', authMiddleware, (req, res) => {
    const folder = req.query.folder || 'site';
    const dirPath = path.join(UPLOADS_DIR, req.params.projectId, folder);

    if (!fs.existsSync(dirPath)) {
        return res.json({ data: [] });
    }

    try {
        const files = fs.readdirSync(dirPath).map(name => {
            const filePath = path.join(dirPath, name);
            const stats = fs.statSync(filePath);
            const isVideo = /\.(mp4|webm)$/i.test(name);
            return {
                name,
                id: name,
                metadata: {
                    mimetype: isVideo ? 'video/mp4' : 'image/' + path.extname(name).slice(1),
                    size: stats.size
                },
                created_at: stats.birthtime,
                updated_at: stats.mtime
            };
        });
        res.json({ data: files });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/media/:projectId/:folder/:fileName
router.delete('/:projectId/:folder/:fileName', authMiddleware, (req, res) => {
    const filePath = path.join(UPLOADS_DIR, req.params.projectId, req.params.folder, req.params.fileName);

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Arquivo não encontrado' });
    }

    try {
        fs.unlinkSync(filePath);
        res.json({ message: 'Arquivo excluído' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/media/url/:projectId/:folder/:fileName — Get public URL
router.get('/url/:projectId/:folder/:fileName', (req, res) => {
    const url = `/uploads/${req.params.projectId}/${req.params.folder}/${req.params.fileName}`;
    res.json({ data: { publicUrl: url } });
});

export default router;
