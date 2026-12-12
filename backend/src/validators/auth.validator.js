const Joi = require('joi');

const email = Joi.string().trim().lowercase().email().max(254);

const register = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(50).required(),
    email: email.required(),
    password: Joi.string()
      .min(8)
      .max(64)
      .pattern(/[A-Za-z]/, 'letter')
      .pattern(/\d/, 'number')
      .required()
      .messages({
        'string.pattern.name': 'password must contain at least one {#name}',
      }),
  }),
};

const login = {
  body: Joi.object({
    email: email.required(),
    // Upper bound stops very long strings being sent to bcrypt.
    password: Joi.string().max(128).required(),
  }),
};

module.exports = { register, login };
