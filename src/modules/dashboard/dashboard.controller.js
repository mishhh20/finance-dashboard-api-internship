const { asyncHandler } = require('../../utils/AppError');
const dashboardService = require('./dashboard.service');

const summary = asyncHandler(async (req, res) => {
  const data = await dashboardService.getSummary(req.user, req.query);
  res.status(200).json({ status: 'success', data });
});

const trends = asyncHandler(async (req, res) => {
  const data = await dashboardService.getTrends(req.user, req.query);
  res.status(200).json({ status: 'success', data });
});

const categories = asyncHandler(async (req, res) => {
  const data = await dashboardService.getCategoryBreakdown(req.user, req.query);
  res.status(200).json({ status: 'success', data });
});

module.exports = { summary, trends, categories };