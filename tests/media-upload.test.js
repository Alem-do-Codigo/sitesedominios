import test from 'node:test';
import assert from 'node:assert/strict';

import { validateMediaUploads } from '../src/utils/mediaRefs.js';

const videoTypes = ['video/mp4', 'video/webm', 'video/ogg'];

test('aceita um vídeo com exatamente 25 MiB', () => {
    assert.doesNotThrow(() => validateMediaUploads([
        { name: 'video.mp4', size: 26214400, type: 'video/mp4' },
    ], videoTypes));
});

test('rejeita todo o lote antes do upload se um ficheiro exceder 25 MiB', () => {
    assert.throws(() => validateMediaUploads([
        { name: 'primeiro.mp4', size: 1, type: 'video/mp4' },
        { name: 'grande.mp4', size: 26214401, type: 'video/mp4' },
    ], videoTypes), /grande\.mp4.*25 MiB/);
});

test('rejeita MIME fora do filtro específico do seletor', () => {
    assert.throws(() => validateMediaUploads([
        { name: 'imagem.png', size: 1, type: 'image/png' },
    ], videoTypes), /imagem\.png.*tipo não permitido/);
});
