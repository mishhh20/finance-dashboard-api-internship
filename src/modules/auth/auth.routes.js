const express = require('express');
const { validate } = require('../../middlewares/index');
const { registerSchema, loginSchema } = require('./auth.validator');
const { registerHandler, loginHandler } = require('./auth.controller');

const router = express.Router();

router.post('/register', validate(registerSchema), registerHandler);
router.post('/login',    validate(loginSchema),    loginHandler);

module.exports = router;