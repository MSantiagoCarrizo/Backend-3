import { mock } from 'node:test';
import { expect } from 'chai';
import { api, assertError, createStore, expectStore, NON_EXISTENT_ID } from './helpers.js';
import { clearDatabase } from './setup.js';
import { storeRepository } from '../src/repositories/store.repository.js';

describe('Stores', () => {
    beforeEach(clearDatabase);

    describe('GET /api/stores', () => {
        it('responde 200 con la lista de comercios', async () => {
            const store = await createStore();

            const res = await api.get('/api/stores');

            expect(res.status).to.equal(200);
            expect(res.body.status).to.equal('success');
            expect(res.body.payload).to.be.an('array').with.lengthOf(1);
            expectStore(res.body.payload[0], { _id: store._id, name: 'Pizzería Roma' });
            expect(res.body).to.include({ page: 1, limit: 10, total: 1, totalPages: 1 });
        });

        it('responde 200 con una lista vacía si no hay comercios', async () => {
            const res = await api.get('/api/stores');

            expect(res.status).to.equal(200);
            expect(res.body).to.deep.equal({ status: 'success', payload: [], page: 1, limit: 10, total: 0, totalPages: 0 });
        });

        it('responde INTERNAL_SERVER_ERROR si falla el repository', async () => {
            mock.method(storeRepository, 'findPaginated', async () => {
                throw new Error('falla inesperada');
            });

            assertError(await api.get('/api/stores'), 500, 'INTERNAL_SERVER_ERROR');
        });
    });

    describe('GET /api/stores/:sid', () => {
        it('con un comercio que no existe responde STORE_NOT_FOUND', async () => {
            assertError(await api.get(`/api/stores/${NON_EXISTENT_ID}`), 404, 'STORE_NOT_FOUND');
        });
    });
});
