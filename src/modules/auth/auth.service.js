const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Role } = require('../../models');
const { AppError } = require('../../utils/AppError');

const SALT_ROUNDS  = 12;
const DEFAULT_ROLE = 'viewer';

/**
 * Creates a new user account assigned the default viewer role.
 * Throws 409 if the email is already taken.
 */
const register = async ({ name, email, password }) => {
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    throw new AppError('This email address is already registered.', 409);
  }

  const viewerRole = await Role.findOne({ where: { name: DEFAULT_ROLE } });
  if (!viewerRole) {
    throw new AppError('Server configuration error: default role is missing.', 500);
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  const newUser = await User.create({
    name,
    email,
    password_hash,
    role_id: viewerRole.id,
  });

  return User.findByPk(newUser.id, {
    include: [{ model: Role, as: 'role' }],
  });
};

/**
 * Verifies login credentials and returns a signed JWT on success.
 * Uses a generic error message to avoid leaking whether an email exists.
 */
const login = async ({ email, password }) => {
  const user = await User.scope('withPassword').findOne({
    where: { email },
    include: [{ model: Role, as: 'role' }],
  });

  if (!user) {
    throw new AppError('Email or password is incorrect.', 401);
  }

  if (!user.is_active) {
    throw new AppError('This account has been disabled. Contact an administrator.', 403);
  }

  const passwordValid = await bcrypt.compare(password, user.password_hash);
  if (!passwordValid) {
    throw new AppError('Email or password is incorrect.', 401);
  }

  const payload = {
    userId:   user.id,
    roleId:   user.role.id,
    roleName: user.role.name,
  };

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

  return {
    token,
    user: {
      id:    user.id,
      name:  user.name,
      email: user.email,
      role:  user.role.name,
    },
  };
};

module.exports = { register, login };
