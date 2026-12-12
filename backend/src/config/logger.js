const fs = require('fs');
const path = require('path');
const winston = require('winston');
const env = require('./env');

const LOG_DIR = path.resolve(__dirname, '../../logs');

if (!env.isTest) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json(),
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}: ${stack || message}${extra}`;
  }),
);

const transports = [];

if (!env.isTest) {
  transports.push(
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'error.log'),
      level: 'error',
      format: fileFormat,
    }),
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'combined.log'),
      format: fileFormat,
    }),
  );
}

if (!env.isProduction && !env.isTest) {
  transports.push(new winston.transports.Console({ format: consoleFormat }));
}

const logger = winston.createLogger({
  level: env.logLevel,
  transports,
  // Tests run without any output; winston needs at least one transport.
  silent: env.isTest,
  exitOnError: false,
});

module.exports = logger;
