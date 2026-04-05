const { asyncHandler } = require('../../utils/AppError');
const recordService = require('./record.service');

const list = asyncHandler(async (req, res) => {
  const result = await recordService.listRecords(req.query, req.user);
  res.status(200).json({ status: 'success', ...result });
});

const getOne = asyncHandler(async (req, res) => {
  const record = await recordService.getRecord(req.params.id, req.user);
  res.status(200).json({ status: 'success', data: record });
});

const create = asyncHandler(async (req, res) => {
  const record = await recordService.createRecord(req.body, req.user);
  res.status(201).json({ status: 'success', message: 'Record created.', data: record });
});

const update = asyncHandler(async (req, res) => {
  const record = await recordService.updateRecord(req.params.id, req.body, req.user);
  res.status(200).json({ status: 'success', message: 'Record updated.', data: record });
});

const remove = asyncHandler(async (req, res) => {
  await recordService.deleteRecord(req.params.id, req.user);
  res.status(200).json({ status: 'success', message: 'Record deleted.' });
});

module.exports = { list, getOne, create, update, remove };