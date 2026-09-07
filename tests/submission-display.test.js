import assert from 'node:assert/strict';
import { submissionDisplayRows } from '../src/utils/submissionDisplay.js';

const schema = [
    { id: 'name', label: 'Nome', type: 'text' },
    {
        id: 'goal',
        label: 'Objetivo',
        type: 'select',
        options: [{ value: 'opt3', label: 'Comprar casa' }],
    },
    {
        id: 'topics',
        label: 'Interesses',
        type: 'checkbox',
        options: [
            { value: 'a', label: 'Habitação' },
            { value: 0, label: 'Sem custo' },
            { value: false, label: 'Não aplicável' },
        ],
    },
];

assert.deepEqual(submissionDisplayRows({
    name: 'Pessoa de Teste',
    goal: 'opt3',
    topics: ['a', 0, false],
    removed_field: 0,
}, schema), [
    { key: 'name', label: 'Nome', value: 'Pessoa de Teste' },
    { key: 'goal', label: 'Objetivo', value: 'Comprar casa' },
    { key: 'topics', label: 'Interesses', value: 'Habitação, Sem custo, Não aplicável' },
    { key: 'removed_field', label: 'removed_field', value: '0' },
]);

assert.deepEqual(submissionDisplayRows({ consent: false, note: null }, null), [
    { key: 'consent', label: 'consent', value: 'false' },
    { key: 'note', label: 'note', value: '' },
]);

console.log('submission display: ok');
