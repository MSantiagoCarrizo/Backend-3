import { expect } from 'chai';
import { api, assertError, createUser, createCustomerAndStore, createOrderAndDriver, validUser, validOrder } from './helpers.js';
import { clearDatabase } from './setup.js';
import { userRepository } from '../src/repositories/user.repository.js';
import { orderRepository } from '../src/repositories/order.repository.js';
import { deliveryRepository } from '../src/repositories/delivery.repository.js';
import StoreModel from '../src/models/store.model.js';

const TOTAL = 25;

const seedMany = async (insertMany, buildItem) => {
    const items = await insertMany(Array.from({ length: TOTAL }, (_, index) => buildItem(index)));

    return items.map((item) => String(item._id));
};

const ENDPOINTS = [
    {
        path: '/api/users',
        seed: () => seedMany(
            (users) => userRepository.insertMany(users),
            (index) => validUser({ email: `usuario${index}@test.com` }),
        ),
    },
    {
        path: '/api/stores',
        seed: async () => {
            const owner = await createUser({ email: 'dueno@test.com', role: 'store' });

            return seedMany(
                (stores) => StoreModel.insertMany(stores),
                (index) => ({ name: `Comercio ${index}`, address: 'Calle Falsa 123', owner: owner._id }),
            );
        },
    },
    {
        path: '/api/orders',
        seed: async () => {
            const { customer, store } = await createCustomerAndStore();

            return seedMany(
                (orders) => orderRepository.insertMany(orders),
                () => ({ ...validOrder(customer._id, store._id), total: 3000 }),
            );
        },
    },
    {
        path: '/api/deliveries',
        seed: async () => {
            const { order, driver } = await createOrderAndDriver();

            return seedMany(
                (deliveries) => deliveryRepository.insertMany(deliveries),
                () => ({ order: order._id, driver: driver._id }),
            );
        },
    },
];

const INVALID_QUERIES = [
    'page=0',
    'page=-1',
    'page=1.5',
    'page=abc',
    'page=',
    'page=1&page=2',
    'page[]=1',
    'page[a]=1',
    'page=99999999999999999999',
    'limit=0',
    'limit=-5',
    'limit=10.5',
    'limit=abc',
    'limit=',
    'limit=101',
    'limit=1&limit=2',
    'limit[]=5',
];

const expectPage = (res, ids, pagination) => {
    expect(res.status).to.equal(200);
    expect(res.body).to.have.all.keys('status', 'payload', 'page', 'limit', 'total', 'totalPages');
    expect(res.body.status).to.equal('success');
    expect(res.body.payload.map((item) => item._id)).to.deep.equal(ids);
    expect(res.body).to.include(pagination);
};

describe('Paginación', () => {
    beforeEach(clearDatabase);

    ENDPOINTS.forEach(({ path, seed }) => {
        describe(`GET ${path}`, () => {
            it('sin parámetros devuelve la página 1 con 10 elementos', async () => {
                const ids = await seed();

                const res = await api.get(path);

                expectPage(res, ids.slice(0, 10), { page: 1, limit: 10, total: TOTAL, totalPages: 3 });
            });

            it('con page devuelve esa página', async () => {
                const ids = await seed();

                const res = await api.get(`${path}?page=2`);

                expectPage(res, ids.slice(10, 20), { page: 2, limit: 10, total: TOTAL, totalPages: 3 });
            });

            it('la última página trae solo los elementos que quedan', async () => {
                const ids = await seed();

                const res = await api.get(`${path}?page=3`);

                expectPage(res, ids.slice(20), { page: 3, limit: 10, total: TOTAL, totalPages: 3 });
            });

            it('con limit devuelve esa cantidad de elementos por página', async () => {
                const ids = await seed();

                const res = await api.get(`${path}?page=2&limit=5`);

                expectPage(res, ids.slice(5, 10), { page: 2, limit: 5, total: TOTAL, totalPages: 5 });
            });

            it('acepta el límite máximo de 100 elementos por página', async () => {
                const ids = await seed();

                const res = await api.get(`${path}?limit=100`);

                expectPage(res, ids, { page: 1, limit: 100, total: TOTAL, totalPages: 1 });
            });

            it('con una página fuera de rango responde 200 con una lista vacía', async () => {
                await seed();

                const res = await api.get(`${path}?page=99`);

                expectPage(res, [], { page: 99, limit: 10, total: TOTAL, totalPages: 3 });
            });

            it('recorrer todas las páginas devuelve cada elemento una sola vez y siempre en el mismo orden', async () => {
                const ids = await seed();
                const received = [];

                for (let page = 1; page <= 4; page++) {
                    const res = await api.get(`${path}?page=${page}&limit=7`);

                    expect(res.status).to.equal(200);
                    received.push(...res.body.payload.map((item) => item._id));
                }

                expect(received).to.deep.equal(ids);
            });

            it('sin elementos responde total 0 y totalPages 0', async () => {
                const res = await api.get(path);

                expectPage(res, [], { page: 1, limit: 10, total: 0, totalPages: 0 });
            });

            it('con valores inválidos responde INVALID_PAGINATION', async () => {
                for (const query of INVALID_QUERIES) {
                    const res = await api.get(`${path}?${query}`);

                    assertError(res, 400, 'INVALID_PAGINATION');
                }
            });
        });
    });
});
