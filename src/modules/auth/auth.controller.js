const { asyncHandler } = require('../../utils/AppError');
const authService = require('./auth.service');

const registerHandler = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  res.status(201).json({
    status: 'success',
    message: 'Account created successfully.',
    data: { id: user.id, name: user.name, email: user.email, role: user.role.name },
  });
});

const loginHandler = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({
    status: 'success',
    message: 'Login successful.',
    data: result,
  });
});

module.exports = { registerHandler, loginHandler };