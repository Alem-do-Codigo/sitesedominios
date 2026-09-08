import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as authUser from '../src/utils/authUser.js';

test('registo valida os dados e nunca envia privilégios fornecidos pelo cliente', () => {
    assert.equal(typeof authUser.signupPayload, 'function');
    const input = {
        fullName: ' Cliente Teste ', email: ' cliente@example.test ',
        password: ' password segura ', confirmPassword: ' password segura ',
        role: 'admin', app_metadata: { role: 'admin' },
    };
    assert.deepEqual(authUser.signupPayload(input, 'https://example.test/login'), {
        email: 'cliente@example.test', password: ' password segura ',
        options: { data: { full_name: 'Cliente Teste' }, emailRedirectTo: 'https://example.test/login' },
    });
    for (const [changes, error] of [
        [{ fullName: ' ' }, 'errorName'],
        [{ fullName: 'a'.repeat(201) }, 'errorName'],
        [{ email: 'invalido' }, 'errorEmail'],
        [{ password: 'curta', confirmPassword: 'curta' }, 'errorPassword'],
        [{ confirmPassword: 'diferente' }, 'errorPasswordMismatch'],
    ]) {
        assert.throws(() => authUser.signupPayload({ ...input, ...changes }, 'https://example.test/login'), new RegExp(error));
    }
    assert.equal(authUser.normalizeUser({ user_metadata: { role: 'admin' }, app_metadata: { role: 'client' } }).role, 'client');
});
