const express = require('express');
const transactionController = require('../controllers/transactionController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(authMiddleware);

// GET /api/transactions/export and /api/transactions/export/csv (must be before /:id)
router.get('/export', transactionController.exportCsv);
router.get('/export/csv', transactionController.exportCsv);

// GET /api/transactions
router.get('/', transactionController.list);

// DELETE /api/transactions/all (dedicated authenticated bulk clear for Settings)
router.delete('/all', transactionController.clearAll);

// GET /api/transactions/:id
router.get('/:id', transactionController.getById);

// POST /api/transactions
router.post(
  '/',
  validate({
    category_id: { required: true, type: 'integer', gt: 0 },
    amount:      { required: true, type: 'number', gt: 0 },
    type:        { required: true, type: 'string', oneOf: ['income', 'expense'] },
    date:        { required: true, type: 'date' },
  }),
  transactionController.create
);

// PUT /api/transactions/:id
router.put(
  '/:id',
  validate({
    category_id: { required: false, type: 'integer', gt: 0 },
    amount:      { required: false, type: 'number', gt: 0 },
    type:        { required: false, type: 'string', oneOf: ['income', 'expense'] },
    date:        { required: false, type: 'date' },
  }),
  transactionController.update
);

// DELETE /api/transactions/:id
router.delete('/:id', transactionController.remove);

module.exports = router;
