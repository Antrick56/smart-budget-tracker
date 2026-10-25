const express = require('express');
const budgetController = require('../controllers/budgetController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(authMiddleware);

// GET /api/budgets
router.get('/', budgetController.list);

// POST /api/budgets
router.post(
  '/',
  validate({
    category_id:  { required: true,  type: 'number' },
    month:        { required: true,  type: 'number', min: 1, max: 12 },
    year:         { required: true,  type: 'number', min: 2000, max: 2100 },
    limit_amount: { required: true,  type: 'number', gte: 0 },
  }),
  budgetController.create
);

// PUT /api/budgets/:id
router.put(
  '/:id',
  validate({
    category_id:  { required: false, type: 'number' },
    month:        { required: false, type: 'number', min: 1, max: 12 },
    year:         { required: false, type: 'number', min: 2000, max: 2100 },
    limit_amount: { required: false, type: 'number', gte: 0 },
  }),
  budgetController.update
);

// DELETE /api/budgets/:id
router.delete('/:id', budgetController.remove);

module.exports = router;
