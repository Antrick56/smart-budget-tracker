const express = require('express');
const goalController = require('../controllers/goalController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(authMiddleware);

// GET /api/goals
router.get('/', goalController.list);

// POST /api/goals
router.post(
  '/',
  validate({
    name:           { required: true,  type: 'string', min: 1, max: 200 },
    target_amount:  { required: true,  type: 'number', gt: 0 },
    current_amount: { required: false, type: 'number', gte: 0 },
    target_date:    { required: false, type: 'date' },
  }),
  goalController.create
);

// PUT /api/goals/:id
router.put(
  '/:id',
  validate({
    name:           { required: false, type: 'string', min: 1, max: 200 },
    target_amount:  { required: false, type: 'number', gt: 0 },
    current_amount: { required: false, type: 'number', gte: 0 },
    target_date:    { required: false, type: 'date' },
  }),
  goalController.update
);

// DELETE /api/goals/:id
router.delete('/:id', goalController.remove);

module.exports = router;
