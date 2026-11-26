import dotenv from 'dotenv';
import { NODE_ENVIRONMENTS, LOG_LEVELS } from '../constants/index.js';

const requiredEnvVars = ['PORT', 'MONGODB_URI', 'NODE_ENV'];

const parsePort = (value) => {
  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT inválido: "${value}". Tiene que ser un número entre 1 y 65535`);
  }

  return port;
};

const parseNodeEnv = (value) => {
  const allowed = Object.values(NODE_ENVIRONMENTS);

  if (!allowed.includes(value)) {
    throw new Error(`NODE_ENV inválido: "${value}". Valores permitidos: ${allowed.join(', ')}`);
  }

  return value;
};

const parseLogLevel = (value, nodeEnv) => {
  if (!value) {
    return nodeEnv === NODE_ENVIRONMENTS.PRODUCTION ? 'info' : 'debug';
  }

  if (!Object.hasOwn(LOG_LEVELS, value)) {
    throw new Error(`LOG_LEVEL inválido: "${value}". Valores permitidos: ${Object.keys(LOG_LEVELS).join(', ')}`);
  }

  return value;
};

const isHttpUrl = (value) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const parseClientUrl = (value) => {
  if (!value) {
    return undefined;
  }

  if (!isHttpUrl(value)) {
    throw new Error(`CLIENT_URL inválida: "${value}". Tiene que ser una URL http o https, por ejemplo http://localhost:5173`);
  }

  return new URL(value).origin;
};

export const loadConfig = (env) => {
  requiredEnvVars.forEach((envVar) => {
    if (!env[envVar]) {
      throw new Error(`Falta configurar la variable de entorno: ${envVar}`);
    }
  });

  const nodeEnv = parseNodeEnv(env.NODE_ENV);

  return {
    port: parsePort(env.PORT),
    mongoUri: env.MONGODB_URI,
    nodeEnv,
    logLevel: parseLogLevel(env.LOG_LEVEL, nodeEnv),
    clientUrl: parseClientUrl(env.CLIENT_URL),
  };
};

dotenv.config();

export const config = loadConfig(process.env);
