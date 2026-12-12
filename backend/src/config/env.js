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
  JWT_ISSUER: Joi.string().default('mini-jira-api'),
  JWT_AUDIENCE: Joi.string().default('mini-jira-client'),
  REFRESH_TOKEN_EXPIRES_IN: Joi.string().pattern(DURATION_PATTERN).default('7d'),
  REFRESH_COOKIE_NAME: Joi.string().default('refreshToken'),
  REFRESH_COOKIE_SAMESITE: Joi.string().valid('strict', 'lax', 'none').default('strict'),
  REFRESH_COOKIE_SECURE: Joi.boolean()
    .default(false)
    .when('REFRESH_COOKIE_SAMESITE', {
      is: 'none',
      then: Joi.valid(true).messages({
        'any.only': 'must be true when REFRESH_COOKIE_SAMESITE=none',
      }),
    }),

  COMMENT_EDIT_WINDOW_MINUTES: Joi.number().integer().min(1).default(20),

  LOG_LEVEL: Joi.string()
    .valid('error', 'warn', 'info', 'http', 'verbose', 'debug')
    .default('info'),

  SEED_ADMIN_NAME: Joi.string().default('Admin'),
  SEED_ADMIN_EMAIL: Joi.string().email().optional(),
  SEED_ADMIN_PASSWORD: Joi.string().min(8).optional(),
  SEED_USER_PASSWORD: Joi.string().min(8).optional(),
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
    accessExpiresInSeconds: durationToMs(value.JWT_ACCESS_EXPIRES_IN) / 1000,
    issuer: value.JWT_ISSUER,
    audience: value.JWT_AUDIENCE,
  }),
  refreshToken: Object.freeze({
    expiresIn: value.REFRESH_TOKEN_EXPIRES_IN,
    expiresInMs: durationToMs(value.REFRESH_TOKEN_EXPIRES_IN),
    cookieName: value.REFRESH_COOKIE_NAME,
    cookieSameSite: value.REFRESH_COOKIE_SAMESITE,
    cookieSecure: value.REFRESH_COOKIE_SECURE,
  }),

  commentEditWindowMs: value.COMMENT_EDIT_WINDOW_MINUTES * 60 * 1000,

  logLevel: value.LOG_LEVEL,

  seedAdmin: Object.freeze({
    name: value.SEED_ADMIN_NAME,
    email: value.SEED_ADMIN_EMAIL,
    password: value.SEED_ADMIN_PASSWORD,
  }),
  seedUserPassword: value.SEED_USER_PASSWORD,
});

module.exports = env;
