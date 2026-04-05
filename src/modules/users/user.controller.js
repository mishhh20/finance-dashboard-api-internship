const { asyncHandler } = require('../../utils/AppError');
const userService = require('./user.service');

const list = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(req.query);
  res.status(200).json({ status: 'success', ...result });
});

const getOne = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  res.status(200).json({ status: 'success', data: user });
});

const updateRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserRole(
    req.params.id, req.body.role, req.user.userId
  );
  res.status(200).json({ status: 'success', message: 'Role updated.', data: user });
});

const deactivate = asyncHandler(async (req, res) => {
  await userService.deactivateUser(req.params.id, req.user.userId);
  res.status(200).json({ status: 'success', message: 'User deactivated.' });
});

module.exports = { list, getOne, updateRole, deactivate };