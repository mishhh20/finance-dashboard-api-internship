const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required()
    .messages({ 'string.min': 'Name must be at least 2 characters.' }),
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().min(8).max(72)
    .pattern(/(?=.*[0-9])/, 'number')
    .required()
    .messages({
      'string.pattern.name': 'Password must contain at least one number.',
      'string.min': 'Password must be at least 8 characters.',
    }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().required(),
});

module.exports = { registerSchema, loginSchema };