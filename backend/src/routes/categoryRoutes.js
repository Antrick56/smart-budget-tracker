const express = require('express');
const categoryController = require('../controllers/categoryController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');

const router = express.Router();

// All category routes require authentication
router.use(authMiddleware);

// GET /api/categories
router.get('/', categoryController.list);

// POST /api/categories
router.post(
  '/',
  validate({
    name: { required: true, type: 'string', min: 1, max: 100 },
    type: { required: true, type: 'string', oneOf: ['income', 'expense'] },
  }),
  categoryController.create
);

// PUT /api/categories/:id
router.put(
  '/:id',
  validate({
    name: { required: false, type: 'string', min: 1, max: 100 },
    type: { required: false, type: 'string', oneOf: ['income', 'expense'] },
  }),
  categoryController.update
);

// DELETE /api/categories/:id
router.delete('/:id', categoryController.remove);

module.exports = router;
