const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

// Get all active orders
router.get('/', orderController.getAllOrders);

// Get single order by ID
router.get('/:orderId', orderController.getOrderById);

// Create new order
router.post('/', orderController.createOrder);

// Update order status
router.patch('/:orderId/status', orderController.updateOrderStatus);

// Cancel order
router.delete('/:orderId', orderController.cancelOrder);

// Get order statistics
router.get('/stats/summary', orderController.getOrderStats);

module.exports = router;