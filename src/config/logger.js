import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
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

const isTest = config.nodeEnv === NODE_ENVIRONMENTS.TEST;

const timestamp = winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' });

const line = winston.format.printf(
    ({ timestamp, level, message }) => `${timestamp} [${level}] ${message}`
);

const transports = [
    new winston.transports.Console({
        format: winston.format.combine(
            winston.format.colorize(),
            timestamp,
            line
        ),
    }),
];

if (!isTest) {
    transports.push(
        new DailyRotateFile({
            filename: 'logs/error-%DATE%.log',
            datePattern: 'YYYY-MM-DD',
            level: 'error',
            maxFiles: '14d',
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