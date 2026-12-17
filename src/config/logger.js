import winston from 'winston';
import { config } from './index.js';
import { LOG_LEVELS, NODE_ENVIRONMENTS } from '../constants/index.js';

const colors = {
    fatal: 'red bold',
    error: 'red',
    warning: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'blue',
};

winston.addColors(colors);

const MAX_LOG_FILE_SIZE = 5 * 1024 * 1024;
const MAX_LOG_FILES = 5;

const isTest = config.nodeEnv === NODE_ENVIRONMENTS.TEST;
const isDevelopment = config.nodeEnv === NODE_ENVIRONMENTS.DEVELOPMENT;

const timestamp = winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' });

const line = winston.format.printf(
    ({ timestamp, level, message }) => `${timestamp} [${level}] ${message}`
);

const transports = [];

if (isDevelopment) {
    transports.push(
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                timestamp,
                line
            ),
        })
    );
}

if (!isTest) {
    transports.push(
        new winston.transports.File({
            filename: 'logs/error.log',
            level: 'error',
            maxsize: MAX_LOG_FILE_SIZE,
            maxFiles: MAX_LOG_FILES,
            tailable: true,
        }),
        new winston.transports.File({
            filename: 'logs/combined.log',
            maxsize: MAX_LOG_FILE_SIZE,
            maxFiles: MAX_LOG_FILES,
            tailable: true,
        })
    );
}

const logger = winston.createLogger({
    levels: LOG_LEVELS,
    level: config.logLevel,
    silent: isTest,
    format: winston.format.combine(timestamp, line),
    transports,
});

export default logger;