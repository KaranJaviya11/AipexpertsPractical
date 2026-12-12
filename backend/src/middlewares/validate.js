const Joi = require('joi');
const ApiError = require('../utils/ApiError');

const JOI_OPTIONS = {
  abortEarly: false, // report every problem, not just the first
  allowUnknown: false, // unknown fields are a validation error
  convert: true, // "2" -> 2 for numbers, trims strings, applies defaults
  errors: { wrap: { label: false } },
};

const SOURCES = ['params', 'query', 'body'];

/**
 * Validates req.params / req.query / req.body against Joi schemas.
 *
 * Usage: validate({ params: Joi.object({...}), query: ..., body: ... })
 *
 * Validated (and converted) values are stored on req.validated.{params,query,body}.
 * req.body is also replaced with the validated body. Express 5 makes req.query
 * read-only, so controllers should read from req.validated.
 */
const validate = (schemas) => {
  const compiled = Object.fromEntries(
    Object.entries(schemas).map(([source, schema]) => [
      source,
      Joi.isSchema(schema) ? schema : Joi.object(schema),
    ]),
  );

  return (req, _res, next) => {
    const errors = [];
    const validated = {};

    for (const source of SOURCES) {
      if (!compiled[source]) {
        continue;
      }
      const { value, error } = compiled[source].validate(req[source] ?? {}, JOI_OPTIONS);
      if (error) {
        errors.push(
          ...error.details.map((detail) => ({
            location: source,
            field: detail.path.join('.'),
            message: detail.message,
          })),
        );
      } else {
        validated[source] = value;
      }
    }

    if (errors.length) {
      return next(ApiError.badRequest('Validation failed', errors));
    }

    req.validated = { ...req.validated, ...validated };
    if (validated.body) {
      req.body = validated.body;
    }
    return next();
  };
};

module.exports = validate;
