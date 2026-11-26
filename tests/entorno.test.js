import mongoose from 'mongoose';
import { expect } from 'chai';
import { api } from './helpers.js';
import { clearDatabase } from './setup.js';
import UserModel from '../src/models/user.model.js';

describe('Entorno de testing', () => {
    it('está conectado a la base de datos de testing', () => {
        expect(mongoose.connection.readyState).to.equal(1);
        expect(mongoose.connection.name).to.match(/test$/);
    });

    it('GET /health responde que la API funciona, con el entorno, el uptime y la hora', async () => {
        const res = await api.get('/health');

        expect(res.status).to.equal(200);
        expect(res.body).to.have.all.keys('status', 'message', 'environment', 'uptime', 'timestamp');
        expect(res.body).to.include({ status: 'success', message: 'API funcionando', environment: 'test' });
        expect(res.body.uptime).to.be.a('number').that.is.at.least(0);
        expect(Number.isInteger(res.body.uptime)).to.equal(true);
        expect(new Date(res.body.timestamp).toISOString()).to.equal(res.body.timestamp);
        expect(Date.now() - new Date(res.body.timestamp).getTime()).to.be.within(0, 5000);
    });

    it('clearDatabase vacía las colecciones', async () => {
        await UserModel.create({
            firstName: 'Ana',
            lastName: 'Pérez',
            email: 'ana@test.com',
            password: 'coder123',
        });
        expect(await UserModel.countDocuments()).to.equal(1);

        await clearDatabase();

        expect(await UserModel.countDocuments()).to.equal(0);
    });
});