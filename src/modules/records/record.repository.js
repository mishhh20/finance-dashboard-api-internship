const { Op } = require('sequelize');
const { FinancialRecord } = require('../../models');
const { getPagination, getPaginationMeta } = require('../../utils/pagination');

/**
 * Builds a Sequelize WHERE clause from the provided filter options.
 * Admins may query any user's records; all other roles are scoped to their own.
 */
const buildFilters = (filters, ownerId, isPrivileged) => {
  const where = {};

  where.user_id = isPrivileged && filters.userId ? filters.userId : ownerId;

  if (filters.type)     where.type = filters.type;
  if (filters.category) where.category = { [Op.like]: `%${filters.category}%` };

  if (filters.from || filters.to) {
    where.record_date = {};
    if (filters.from) where.record_date[Op.gte] = filters.from;
    if (filters.to)   where.record_date[Op.lte] = filters.to;
  }

  if (filters.search) {
    where[Op.or] = [
      { description: { [Op.like]: `%${filters.search}%` } },
      { category:    { [Op.like]: `%${filters.search}%` } },
    ];
  }

  return where;
};

const findAll = async (filters, ownerId, isPrivileged) => {
  const { page, limit, offset } = getPagination(filters);
  const where = buildFilters(filters, ownerId, isPrivileged);

  const { count, rows } = await FinancialRecord.findAndCountAll({
    where,
    order: [[filters.sortBy || 'record_date', filters.sortOrder || 'DESC']],
    limit,
    offset,
  });

  return {
    records:    rows,
    pagination: getPaginationMeta(count, page, limit),
  };
};

const findById = async (id) => FinancialRecord.findByPk(id);

const create = async (data) => FinancialRecord.create(data);

const update = async (id, data) => {
  const record = await FinancialRecord.findByPk(id);
  if (!record) return null;
  return record.update(data);
};

const softDelete = async (id) => {
  const record = await FinancialRecord.findByPk(id);
  if (!record) return null;
  return record.update({ is_deleted: true, deleted_at: new Date() });
};

module.exports = { findAll, findById, create, update, softDelete };
