const Joi = require('joi');

const createSchema = Joi.object({
  type: Joi.string().valid('income', 'expense').required(),
  amount: Joi.number().positive().precision(2).max(999999999).required()
    .messages({ 'number.positive': 'Amount must be a positive number.' }),
  category: Joi.string().min(1).max(100).required(),
  description: Joi.string().max(500).optional().allow(''),
  record_date: Joi.date().iso().max('now').required()
    .messages({ 'date.max': 'Record date cannot be in the future.' }),
});

// PUT — full replacement, all fields required (same rules as create)
const putSchema = createSchema;

// PATCH — partial update, all fields optional, at least one required
const updateSchema = Joi.object({
  type: Joi.string().valid('income', 'expense'),
  amount: Joi.number().positive().precision(2).max(999999999),
  category: Joi.string().min(1).max(100),
  description: Joi.string().max(500).allow(''),
  record_date: Joi.date().iso().max('now'),
}).min(1);

const listQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  type: Joi.string().valid('income', 'expense'),
  category: Joi.string().max(100),
  from: Joi.date().iso(),
  to: Joi.date().iso().when('from', {
    is: Joi.exist(),
    then: Joi.date().min(Joi.ref('from')).messages({
      'date.min': '"to" must be after "from".',
    }),
  }),
  search: Joi.string().max(100),
  sortBy: Joi.string().valid('amount', 'record_date', 'created_at').default('record_date'),
  sortOrder: Joi.string().valid('ASC', 'DESC').default('DESC'),
  userId: Joi.number().integer(),
});

module.exports = { createSchema, putSchema, updateSchema, listQuerySchema };