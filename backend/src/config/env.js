const path = require('path');
const dotenv = require('dotenv');
const Joi = require('joi');
const { durationToMs, DURATION_PATTERN } = require('../utils/duration');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().port().default(5000),
  CLIENT_URL: Joi.string().uri().required(),

  MONGO_URI: Joi.string()
    .uri({ scheme: ['mongodb', 'mongodb+srv'] })
    .required(),
  MONGO_URI_TEST: Joi.string()
    .uri({ scheme: ['mongodb', 'mongodb+srv'] })
    .when('NODE_ENV', { is: 'test', then: Joi.required(), otherwise: Joi.optional() }),

  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().pattern(DURATION_PATTERN).default('5m'),
  REFRESH_TOKEN_EXPIRES_IN: Joi.string().pattern(DURATION_PATTERN).default('7d'),
  REFRESH_COOKIE_NAME: Joi.string().default('refreshToken'),

  COMMENT_EDIT_WINDOW_MINUTES: Joi.number().integer().min(1).default(20),

  LOG_LEVEL: Joi.string()
    .valid('error', 'warn', 'info', 'http', 'verbose', 'debug')
    .default('info'),

  SEED_ADMIN_NAME: Joi.string().default('Admin'),
  SEED_ADMIN_EMAIL: Joi.string().email().optional(),
  SEED_ADMIN_PASSWORD: Joi.string().min(8).optional(),
}).unknown(true);

const { value, error } = envSchema.validate(process.env, { abortEarly: false });

if (error) {
  // Logger depends on this config, so fail fast with a plain error.
  throw new Error(`Invalid environment configuration: ${error.message}`);
}

const env = Object.freeze({
  nodeEnv: value.NODE_ENV,
  isProduction: value.NODE_ENV === 'production',
  isTest: value.NODE_ENV === 'test',
  port: value.PORT,
  clientUrl: value.CLIENT_URL,

  mongoUri: value.NODE_ENV === 'test' ? value.MONGO_URI_TEST : value.MONGO_URI,

  jwt: Object.freeze({
    accessSecret: value.JWT_ACCESS_SECRET,
    accessExpiresIn: value.JWT_ACCESS_EXPIRES_IN,
  }),
  refreshToken: Object.freeze({
    expiresIn: value.REFRESH_TOKEN_EXPIRES_IN,
    expiresInMs: durationToMs(value.REFRESH_TOKEN_EXPIRES_IN),
    cookieName: value.REFRESH_COOKIE_NAME,
  }),

  commentEditWindowMs: value.COMMENT_EDIT_WINDOW_MINUTES * 60 * 1000,

  logLevel: value.LOG_LEVEL,

  seedAdmin: Object.freeze({
    name: value.SEED_ADMIN_NAME,
    email: value.SEED_ADMIN_EMAIL,
    password: value.SEED_ADMIN_PASSWORD,
  }),
});

module.exports = env;
