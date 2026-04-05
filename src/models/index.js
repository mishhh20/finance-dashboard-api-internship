const { sequelize } = require('../config/database');
const Role = require('./Role');
const User = require('./User');
const FinancialRecord = require('./FinancialRecord');

// Associations — define ALL relationships here, never in individual model files

// A user belongs to one role
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });
// A role has many users
Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });

// A financial record belongs to one user
FinancialRecord.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
// A user has many financial records
User.hasMany(FinancialRecord, { foreignKey: 'user_id', as: 'records' });

module.exports = { sequelize, Role, User, FinancialRecord };