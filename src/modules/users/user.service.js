const { User, Role } = require('../../models');
const { Op } = require('sequelize');
const { AppError } = require('../../utils/AppError');
const { getPagination, getPaginationMeta } = require('../../utils/pagination');

const listUsers = async (query) => {
  const { page, limit, offset } = getPagination(query);
  const where = {};

  if (query.search) {
    where[Op.or] = [
      { name:  { [Op.like]: `%${query.search}%` } },
      { email: { [Op.like]: `%${query.search}%` } },
    ];
  }

  const { count, rows } = await User.findAndCountAll({
    where,
    include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });

  return { users: rows, pagination: getPaginationMeta(count, page, limit) };
};

const getUserById = async (id) => {
  const user = await User.findByPk(id, {
    include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
  });
  if (!user) throw new AppError('User not found.', 404);
  return user;
};

/**
 * Assigns a new role to the target user.
 * Admins cannot reassign their own role.
 */
const updateUserRole = async (targetId, roleName, requesterId) => {
  if (parseInt(targetId) === requesterId) {
    throw new AppError('You cannot change your own role.', 400);
  }

  const role = await Role.findOne({ where: { name: roleName } });
  if (!role) throw new AppError(`Role '${roleName}' does not exist.`, 400);

  const user = await User.findByPk(targetId);
  if (!user) throw new AppError('User not found.', 404);

  await user.update({ role_id: role.id });
  return getUserById(targetId);
};

/**
 * Soft-deactivates a user account.
 * Admins cannot deactivate their own account.
 */
const deactivateUser = async (targetId, requesterId) => {
  if (parseInt(targetId) === requesterId) {
    throw new AppError('You cannot deactivate your own account.', 400);
  }

  const user = await User.findByPk(targetId);
  if (!user) throw new AppError('User not found.', 404);
  if (!user.is_active) throw new AppError('User is already inactive.', 400);

  await user.update({ is_active: false });
};

module.exports = { listUsers, getUserById, updateUserRole, deactivateUser };
