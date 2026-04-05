const { AppError } = require('../../utils/AppError');
const recordRepository = require('./record.repository');

/** Returns true if the user's role can access all records, not just their own. */
const hasGlobalReadAccess = (roleName) =>
  ['admin', 'analyst'].includes(roleName);

const listRecords = async (filters, requestingUser) => {
  const canReadAll = hasGlobalReadAccess(requestingUser.roleName);
  return recordRepository.findAll(filters, requestingUser.userId, canReadAll);
};

const getRecord = async (id, requestingUser) => {
  const record = await recordRepository.findById(id);

  if (!record) throw new AppError('Record not found.', 404);

  if (!hasGlobalReadAccess(requestingUser.roleName) && record.user_id !== requestingUser.userId) {
    throw new AppError('You do not have permission to view this record.', 403);
  }

  return record;
};

const createRecord = async (body, requestingUser) => {
  return recordRepository.create({ ...body, user_id: requestingUser.userId });
};

const updateRecord = async (id, body, requestingUser) => {
  const record = await recordRepository.findById(id);

  if (!record) throw new AppError('Record not found.', 404);

  if (requestingUser.roleName !== 'admin' && record.user_id !== requestingUser.userId) {
    throw new AppError('You do not have permission to update this record.', 403);
  }

  return recordRepository.update(id, body);
};

const deleteRecord = async (id, requestingUser) => {
  const record = await recordRepository.findById(id);

  if (!record) throw new AppError('Record not found.', 404);

  if (requestingUser.roleName !== 'admin' && record.user_id !== requestingUser.userId) {
    throw new AppError('You do not have permission to delete this record.', 403);
  }

  return recordRepository.softDelete(id);
};

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
