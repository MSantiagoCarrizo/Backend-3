import { mock } from 'node:test';
import { expect } from 'chai';
import { api, assertError, createStore, createUser, expectStore, NON_EXISTENT_ID } from './helpers.js';
import { clearDatabase } from './setup.js';
import { storeRepository } from '../src/repositories/store.repository.js';

const failWith = (method) =>
    mock.method(storeRepository, method, async () => {
        throw new Error('falla inesperada');
    });

const createOwner = () => createUser({ email: 'dueno@test.com', firstName: 'Dueño', role: 'store' });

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
            failWith('findPaginated');

            assertError(await api.get('/api/stores'), 500, 'INTERNAL_SERVER_ERROR');
        });
    });

    describe('POST /api/stores', () => {
        it('responde 201 con el comercio creado y activo por defecto', async () => {
            const owner = await createOwner();

            const res = await api
                .post('/api/stores')
                .send({ name: 'Pizzería Roma', address: 'Calle Falsa 123', owner: owner._id });

            expect(res.status).to.equal(201);
            expect(res.body.status).to.equal('success');
            expectStore(res.body.payload, {
                name: 'Pizzería Roma',
                address: 'Calle Falsa 123',
                owner: owner._id,
                isActive: true,
            });
        });

        it('sin los campos obligatorios responde VALIDATION_ERROR', async () => {
            assertError(await api.post('/api/stores').send({ name: 'Pizzería Roma' }), 400, 'VALIDATION_ERROR');
        });

        it('con un owner que no tiene formato de ID responde VALIDATION_ERROR', async () => {
            const res = await api
                .post('/api/stores')
                .send({ name: 'Pizzería Roma', address: 'Calle Falsa 123', owner: 'abc' });

            assertError(res, 400, 'VALIDATION_ERROR');
        });

        it('con un JSON mal formado responde INVALID_JSON', async () => {
            const res = await api
                .post('/api/stores')
                .set('Content-Type', 'application/json')
                .send('{"name": ');

            assertError(res, 400, 'INVALID_JSON');
        });

        it('responde INTERNAL_SERVER_ERROR si falla el repository', async () => {
            const owner = await createOwner();
            failWith('create');

            const res = await api
                .post('/api/stores')
                .send({ name: 'Pizzería Roma', address: 'Calle Falsa 123', owner: owner._id });

            assertError(res, 500, 'INTERNAL_SERVER_ERROR');
        });
    });

    describe('GET /api/stores/:sid', () => {
        it('responde 200 con el comercio', async () => {
            const store = await createStore();

            const res = await api.get(`/api/stores/${store._id}`);

            expect(res.status).to.equal(200);
            expect(res.body.status).to.equal('success');
            expectStore(res.body.payload, { _id: store._id, name: 'Pizzería Roma', address: 'Calle Falsa 123' });
        });

        it('con un ID con formato inválido responde INVALID_ID', async () => {
            assertError(await api.get('/api/stores/abc'), 400, 'INVALID_ID');
        });

        it('con un comercio que no existe responde STORE_NOT_FOUND', async () => {
            assertError(await api.get(`/api/stores/${NON_EXISTENT_ID}`), 404, 'STORE_NOT_FOUND');
        });

        it('responde INTERNAL_SERVER_ERROR si falla el repository', async () => {
            failWith('findById');

            assertError(await api.get(`/api/stores/${NON_EXISTENT_ID}`), 500, 'INTERNAL_SERVER_ERROR');
        });
    });

    describe('PUT /api/stores/:sid', () => {
        it('responde 200 y actualiza solo los campos enviados', async () => {
            const store = await createStore();

            const res = await api.put(`/api/stores/${store._id}`).send({ name: 'Pizzería Roma Centro', isActive: false });

            expect(res.status).to.equal(200);
            expect(res.body.status).to.equal('success');
            expectStore(res.body.payload, {
                _id: store._id,
                name: 'Pizzería Roma Centro',
                address: 'Calle Falsa 123',
                isActive: false,
            });
        });

        it('el cambio queda guardado', async () => {
            const store = await createStore();
            await api.put(`/api/stores/${store._id}`).send({ address: 'Av. Corrientes 1234' });

            const res = await api.get(`/api/stores/${store._id}`);

            expect(res.body.payload.address).to.equal('Av. Corrientes 1234');
        });

        it('con un ID con formato inválido responde INVALID_ID', async () => {
            assertError(await api.put('/api/stores/abc').send({ name: 'Pizzería Roma' }), 400, 'INVALID_ID');
        });

        it('con un owner que no tiene formato de ID responde INVALID_ID', async () => {
            const store = await createStore();

            assertError(await api.put(`/api/stores/${store._id}`).send({ owner: 'abc' }), 400, 'INVALID_ID');
        });

        it('con un name vacío responde VALIDATION_ERROR', async () => {
            const store = await createStore();

            assertError(await api.put(`/api/stores/${store._id}`).send({ name: '' }), 400, 'VALIDATION_ERROR');
        });

        it('con un JSON mal formado responde INVALID_JSON', async () => {
            const store = await createStore();

            const res = await api
                .put(`/api/stores/${store._id}`)
                .set('Content-Type', 'application/json')
                .send('{"name": ');

            assertError(res, 400, 'INVALID_JSON');
        });

        it('con un comercio que no existe responde STORE_NOT_FOUND', async () => {
            const res = await api.put(`/api/stores/${NON_EXISTENT_ID}`).send({ name: 'Pizzería Roma' });

            assertError(res, 404, 'STORE_NOT_FOUND');
        });

        it('responde INTERNAL_SERVER_ERROR si falla el repository', async () => {
            failWith('update');

            const res = await api.put(`/api/stores/${NON_EXISTENT_ID}`).send({ name: 'Pizzería Roma' });

            assertError(res, 500, 'INTERNAL_SERVER_ERROR');
        });
    });

    describe('DELETE /api/stores/:sid', () => {
        it('responde 200 con el comercio eliminado, que ya no se puede consultar', async () => {
            const store = await createStore();

            const res = await api.delete(`/api/stores/${store._id}`);

            expect(res.status).to.equal(200);
            expect(res.body.status).to.equal('success');
            expectStore(res.body.payload, { _id: store._id, name: 'Pizzería Roma' });
            assertError(await api.get(`/api/stores/${store._id}`), 404, 'STORE_NOT_FOUND');
        });

        it('con un ID con formato inválido responde INVALID_ID', async () => {
            assertError(await api.delete('/api/stores/abc'), 400, 'INVALID_ID');
        });

        it('con un comercio que no existe responde STORE_NOT_FOUND', async () => {
            assertError(await api.delete(`/api/stores/${NON_EXISTENT_ID}`), 404, 'STORE_NOT_FOUND');
        });

        it('responde INTERNAL_SERVER_ERROR si falla el repository', async () => {
            failWith('delete');

            assertError(await api.delete(`/api/stores/${NON_EXISTENT_ID}`), 500, 'INTERNAL_SERVER_ERROR');
        });
    });
});
