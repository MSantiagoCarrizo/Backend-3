import { execFileSync } from 'node:child_process';
import { expect } from 'chai';
import { loadConfig } from '../src/config/index.js';

const validEnv = (env = {}) => ({
    PORT: '3000',
    MONGODB_URI: 'mongodb://localhost:27017/shipnow',
    NODE_ENV: 'development',
    ...env,
});

const loggerLevelWith = (logLevel) =>
    execFileSync(
        process.execPath,
        ['--input-type=module', '-e', "import logger from './src/config/logger.js'; console.log(logger.level);"],
        { env: { ...process.env, LOG_LEVEL: logLevel }, encoding: 'utf8' }
    ).trim();

describe('Configuración', () => {
    describe('loadConfig', () => {
        it('devuelve la configuración con el puerto como número', () => {
            expect(loadConfig(validEnv())).to.deep.equal({
                port: 3000,
                mongoUri: 'mongodb://localhost:27017/shipnow',
                nodeEnv: 'development',
                logLevel: 'debug',
                clientUrl: undefined,
            });
        });

        it('acepta los entornos development, test y production', () => {
            for (const nodeEnv of ['development', 'test', 'production']) {
                expect(loadConfig(validEnv({ NODE_ENV: nodeEnv })).nodeEnv).to.equal(nodeEnv);
            }
        });

        it('si falta una variable obligatoria falla indicando cuál', () => {
            for (const name of ['PORT', 'MONGODB_URI', 'NODE_ENV']) {
                const env = validEnv();
                delete env[name];

                expect(() => loadConfig(env)).to.throw(`Falta configurar la variable de entorno: ${name}`);
            }
        });

        it('una variable obligatoria vacía cuenta como faltante', () => {
            expect(() => loadConfig(validEnv({ MONGODB_URI: '' }))).to.throw(
                'Falta configurar la variable de entorno: MONGODB_URI'
            );
        });

        it('con un NODE_ENV que no existe falla e indica los valores permitidos', () => {
            for (const nodeEnv of ['prod', 'Production', 'staging']) {
                expect(() => loadConfig(validEnv({ NODE_ENV: nodeEnv }))).to.throw(
                    `NODE_ENV inválido: "${nodeEnv}". Valores permitidos: development, test, production`
                );
            }
        });

        it('con un PORT que no es un puerto válido falla', () => {
            for (const port of ['abc', '0', '-1', '70000', '3000.5']) {
                expect(() => loadConfig(validEnv({ PORT: port }))).to.throw(`PORT inválido: "${port}"`);
            }
        });

        it('el mensaje de error no muestra el valor de MONGODB_URI', () => {
            const env = validEnv({ MONGODB_URI: 'mongodb://usuario:secreto@host/shipnow', PORT: 'abc' });

            expect(() => loadConfig(env)).to.throw().that.satisfies((error) => !error.message.includes('secreto'));
        });
    });

    describe('LOG_LEVEL', () => {
        it('sin LOG_LEVEL usa debug fuera de producción e info en producción', () => {
            expect(loadConfig(validEnv({ NODE_ENV: 'development' })).logLevel).to.equal('debug');
            expect(loadConfig(validEnv({ NODE_ENV: 'production' })).logLevel).to.equal('info');
        });

        it('un LOG_LEVEL vacío cuenta como no configurado', () => {
            expect(loadConfig(validEnv({ NODE_ENV: 'production', LOG_LEVEL: '' })).logLevel).to.equal('info');
        });

        it('respeta el LOG_LEVEL configurado', () => {
            for (const level of ['fatal', 'error', 'warning', 'info', 'http', 'debug']) {
                expect(loadConfig(validEnv({ NODE_ENV: 'production', LOG_LEVEL: level })).logLevel).to.equal(level);
            }
        });

        it('con un LOG_LEVEL que no existe falla e indica los valores permitidos', () => {
            for (const level of ['verbose', 'INFO', 'toString']) {
                expect(() => loadConfig(validEnv({ LOG_LEVEL: level }))).to.throw(
                    `LOG_LEVEL inválido: "${level}". Valores permitidos: fatal, error, warning, info, http, debug`
                );
            }
        });

        it('el logger usa el nivel de LOG_LEVEL', () => {
            expect(loggerLevelWith('error')).to.equal('error');
            expect(loggerLevelWith('warning')).to.equal('warning');
        });
    });

    describe('CLIENT_URL', () => {
        it('sin CLIENT_URL, o vacía, no queda configurada', () => {
            expect(loadConfig(validEnv()).clientUrl).to.equal(undefined);
            expect(loadConfig(validEnv({ CLIENT_URL: '' })).clientUrl).to.equal(undefined);
        });

        it('se guarda solo el origen, sin barra final ni ruta', () => {
            expect(loadConfig(validEnv({ CLIENT_URL: 'http://localhost:5173/' })).clientUrl).to.equal('http://localhost:5173');
            expect(loadConfig(validEnv({ CLIENT_URL: 'https://app.shipnow.com/panel' })).clientUrl).to.equal(
                'https://app.shipnow.com'
            );
        });

        it('con una URL inválida falla', () => {
            for (const url of ['localhost:5173', 'abc', 'ftp://shipnow.com']) {
                expect(() => loadConfig(validEnv({ CLIENT_URL: url }))).to.throw(`CLIENT_URL inválida: "${url}"`);
            }
        });
    });
});