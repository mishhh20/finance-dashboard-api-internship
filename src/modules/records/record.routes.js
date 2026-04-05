const express = require('express');
const { authenticate, authorize, validate } = require('../../middlewares/index');
const { createSchema, updateSchema, putSchema, listQuerySchema } = require('./record.validator');
const recordController = require('./record.controller');

const router = express.Router();

// All record routes require authentication
router.use(authenticate);

// Read — all authenticated roles (admin, analyst, viewer)
router.get('/',    validate(listQuerySchema, 'query'), recordController.list);
router.get('/:id',                                     recordController.getOne);

// Write — analysts are read-only, only admin and viewer can mutate records
router.post('/',     authorize('admin', 'viewer'), validate(createSchema),  recordController.create);
router.put('/:id',   authorize('admin', 'viewer'), validate(putSchema),     recordController.update);
router.patch('/:id', authorize('admin', 'viewer'), validate(updateSchema),  recordController.update);
router.delete('/:id', authorize('admin', 'viewer'),                         recordController.remove);

module.exports = router;