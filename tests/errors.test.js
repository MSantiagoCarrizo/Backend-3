import { mock } from 'node:test';
import { expect } from 'chai';
import { api, assertError, validUser, NON_EXISTENT_ID } from './helpers.js';
import { clearDatabase } from './setup.js';
import { userRepository } from '../src/repositories/user.repository.js';
import { MAX_JSON_SIZE } from '../src/constants/index.js';

describe('Ruta inexistente', () => {
    it('GET /api/nada responde ROUTE_NOT_FOUND', async () => {
        const res = await api.get('/api/nada');

        assertError(res, 404, 'ROUTE_NOT_FOUND');
    });
});

describe('Error 11000 de Mongo (valor repetido en un campo único)', () => {
    const duplicateKeyError = (keyPattern) =>
        Object.assign(new Error('E11000 duplicate key error'), { code: 11000, keyPattern });

    const postUser = () => api.post('/api/users').send({ email: 'ana@mail.com' });

    it('si el campo repetido es otro responde DUPLICATE_KEY', async () => {
        mock.method(userRepository, 'create', async () => {
            throw duplicateKeyError({ dni: 1 });
        });

        assertError(await postUser(), 409, 'DUPLICATE_KEY');
    });

    it('si el error no trae keyPattern responde DUPLICATE_KEY', async () => {
        mock.method(userRepository, 'create', async () => {
            throw duplicateKeyError(undefined);
        });

        assertError(await postUser(), 409, 'DUPLICATE_KEY');
    });
});

describe('Error inesperado', () => {
    it('responde INTERNAL_SERVER_ERROR con el formato unificado y sin mostrar el detalle', async () => {
        mock.method(userRepository, 'findPaginated', async () => {
            throw new Error('detalle interno que no debe llegar al cliente');
        });

        const res = await api.get('/api/users');

        assertError(res, 500, 'INTERNAL_SERVER_ERROR');
        expect(JSON.stringify(res.body)).to.not.include('detalle interno');
    });
});

describe('Body JSON demasiado grande', () => {
    const BIG_BODY = JSON.stringify({ firstName: 'a'.repeat(MAX_JSON_SIZE) });

    const JSON_ENDPOINTS = [
        ['post', '/api/users'],
        ['put', `/api/users/${NON_EXISTENT_ID}`],
        ['post', '/api/stores'],
        ['put', `/api/stores/${NON_EXISTENT_ID}`],
        ['post', '/api/orders'],
        ['put', `/api/orders/${NON_EXISTENT_ID}/status`],
        ['post', '/api/deliveries'],
        ['put', `/api/deliveries/${NON_EXISTENT_ID}/status`],
        ['post', '/api/mocks/generateData'],
    ];

    beforeEach(clearDatabase);

    JSON_ENDPOINTS.forEach(([method, path]) => {
        it(`${method.toUpperCase()} ${path} con más de 100 KB responde PAYLOAD_TOO_LARGE`, async () => {
            const res = await api[method](path).set('Content-Type', 'application/json').send(BIG_BODY);

            assertError(res, 413, 'PAYLOAD_TOO_LARGE');
        });
    });

    it('un body por debajo del límite se procesa normalmente', async () => {
        const res = await api.post('/api/users').send(validUser({ firstName: 'a'.repeat(MAX_JSON_SIZE - 1024) }));

        expect(res.status).to.equal(201);
    });
});
