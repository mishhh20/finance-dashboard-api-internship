const express = require('express');
const { authenticate, authorize } = require('../../middlewares/index');
const userController = require('./user.controller');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/',           userController.list);
router.get('/:id',        userController.getOne);
router.patch('/:id/role', userController.updateRole);
router.delete('/:id',     userController.deactivate);

module.exports = router;