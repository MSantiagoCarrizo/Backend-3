import { expect } from 'chai';
import request from 'supertest';
import { assertError } from './helpers.js';
import { createApp } from '../src/app.js';
import { config } from '../src/config/index.js';

const buildApi = (settings) => request(createApp({ ...config, clientUrl: undefined, ...settings }));

describe('Entornos', () => {
    describe('producción', () => {
        const production = buildApi({ nodeEnv: 'production' });

        it('GET /health informa el entorno production', async () => {
            const res = await production.get('/health');

            expect(res.status).to.equal(200);
            expect(res.body).to.include({ status: 'success', environment: 'production' });
        });

        it('los endpoints de negocio siguen disponibles', async () => {
            const res = await production.get('/api/users');

            expect(res.status).to.equal(200);
            expect(res.body.status).to.equal('success');
        });

        it('los endpoints de mocks responden ROUTE_NOT_FOUND', async () => {
            assertError(await production.get('/api/mocks/mockingusers'), 404, 'ROUTE_NOT_FOUND');
            assertError(await production.get('/api/mocks/mockingorders'), 404, 'ROUTE_NOT_FOUND');
            assertError(await production.post('/api/mocks/generateData').send({ users: 1 }), 404, 'ROUTE_NOT_FOUND');
        });

        it('GET /loggerTest responde ROUTE_NOT_FOUND', async () => {
            assertError(await production.get('/loggerTest'), 404, 'ROUTE_NOT_FOUND');
        });

        it('Swagger sigue disponible', async () => {
            const res = await production.get('/api/docs/');

            expect(res.status).to.equal(200);
            expect(res.text).to.include('<title>Swagger UI</title>');
        });

        it('Swagger no documenta los endpoints que están apagados', async () => {
            const res = await production.get('/api/docs/swagger-ui-init.js');

            expect(res.text).to.include('"/api/users"');
            expect(res.text).to.include('"/api/stores"');
            expect(res.text).to.include('"/api/orders"');
            expect(res.text).to.include('"/health"');
            expect(res.text).to.not.include('/api/mocks');
            expect(res.text).to.not.include('/loggerTest');
            expect(res.text).to.not.include('"Mocks"');
            expect(res.text).to.not.include('"Logger"');
        });
    });

    describe('fuera de producción', () => {
        const development = buildApi({ nodeEnv: 'development' });

        it('GET /health informa el entorno development', async () => {
            const res = await development.get('/health');

            expect(res.body).to.include({ environment: 'development' });
        });

        it('los mocks y /loggerTest están disponibles', async () => {
            expect((await development.get('/api/mocks/mockingusers?qty=1')).status).to.equal(200);
            expect((await development.get('/loggerTest')).status).to.equal(200);
        });
    });
});

describe('CORS', () => {
    it('sin CLIENT_URL permite cualquier origen', async () => {
        const res = await buildApi({ nodeEnv: 'test' }).get('/health').set('Origin', 'http://otro-sitio.com');

        expect(res.headers['access-control-allow-origin']).to.equal('*');
    });

    it('con CLIENT_URL solo habilita ese origen', async () => {
        const restricted = buildApi({ nodeEnv: 'test', clientUrl: 'http://localhost:5173' });

        const allowed = await restricted.get('/health').set('Origin', 'http://localhost:5173');
        const other = await restricted.get('/health').set('Origin', 'http://otro-sitio.com');

        expect(allowed.headers['access-control-allow-origin']).to.equal('http://localhost:5173');
        expect(other.headers['access-control-allow-origin']).to.equal('http://localhost:5173');
        expect(other.headers['access-control-allow-origin']).to.not.equal('http://otro-sitio.com');
    });
});