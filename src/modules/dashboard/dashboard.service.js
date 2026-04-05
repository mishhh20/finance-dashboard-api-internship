const { sequelize } = require('../../models');
const { QueryTypes } = require('sequelize');

/**
 * Resolves which user's data to query.
 * Admins and analysts may pass a userId param; viewers always see only their own.
 */
const resolveUserId = (currentUser, queryUserId) => {
  const canAccessAny = ['admin', 'analyst'].includes(currentUser.roleName);
  return canAccessAny && queryUserId
    ? parseInt(queryUserId)
    : currentUser.userId;
};

const getSummary = async (currentUser, query) => {
  const userId = resolveUserId(currentUser, query.userId);
  const conditions   = ['is_deleted = false', 'user_id = :userId'];
  const replacements = { userId };

  if (query.from) { conditions.push('record_date >= :from'); replacements.from = query.from; }
  if (query.to)   { conditions.push('record_date <= :to');   replacements.to   = query.to;   }

  const [row] = await sequelize.query(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense,
       COALESCE(SUM(CASE WHEN type = 'income'  THEN  amount
                         WHEN type = 'expense' THEN -amount END), 0)       AS net_balance,
       COUNT(*) AS record_count
     FROM financial_records
     WHERE ${conditions.join(' AND ')}`,
    { replacements, type: QueryTypes.SELECT }
  );

  return {
    total_income:  parseFloat(row.total_income),
    total_expense: parseFloat(row.total_expense),
    net_balance:   parseFloat(row.net_balance),
    record_count:  parseInt(row.record_count),
    date_range: { from: query.from || null, to: query.to || null },
  };
};

const getTrends = async (currentUser, query) => {
  const userId = resolveUserId(currentUser, query.userId);
  const year   = parseInt(query.year) || new Date().getFullYear();

  const rows = await sequelize.query(
    `SELECT
       DATE_FORMAT(record_date, '%Y-%m') AS month,
       SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END) AS income,
       SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense,
       SUM(CASE WHEN type = 'income'  THEN  amount
                WHEN type = 'expense' THEN -amount END)       AS net
     FROM financial_records
     WHERE user_id = :userId
       AND is_deleted = false
       AND YEAR(record_date) = :year
     GROUP BY DATE_FORMAT(record_date, '%Y-%m')
     ORDER BY month ASC`,
    { replacements: { userId, year }, type: QueryTypes.SELECT }
  );

  const monthMap = {};
  rows.forEach((r) => {
    monthMap[r.month] = {
      income:  parseFloat(r.income),
      expense: parseFloat(r.expense),
      net:     parseFloat(r.net),
    };
  });

  return Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`;
    return { month: key, ...(monthMap[key] ?? { income: 0, expense: 0, net: 0 }) };
  });
};

const getCategoryBreakdown = async (currentUser, query) => {
  const userId = resolveUserId(currentUser, query.userId);
  const type   = ['income', 'expense'].includes(query.type) ? query.type : 'expense';

  const rows = await sequelize.query(
    `SELECT
       category,
       COUNT(*)    AS count,
       SUM(amount) AS total,
       ROUND(
         SUM(amount) * 100.0 / NULLIF(
           (SELECT SUM(amount) FROM financial_records
            WHERE user_id = :userId AND type = :type AND is_deleted = false),
         0), 2) AS percentage
     FROM financial_records
     WHERE user_id = :userId AND type = :type AND is_deleted = false
     GROUP BY category
     ORDER BY total DESC`,
    { replacements: { userId, type }, type: QueryTypes.SELECT }
  );

  return rows.map((r) => ({
    category:   r.category,
    count:      parseInt(r.count),
    total:      parseFloat(r.total),
    percentage: parseFloat(r.percentage),
  }));
};

module.exports = { getSummary, getTrends, getCategoryBreakdown };
