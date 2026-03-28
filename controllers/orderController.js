const { v4: uuidv4 } = require('uuid');

// Simulate order processing
const processOrder = (order) => {
  const totalTime = order.quantity * 0.1; // 0.1 seconds per follower
  const updateInterval = Math.max(1000, totalTime * 100); // Update every second or based on quantity

  const interval = setInterval(() => {
    const orderIndex = global.activeOrders.findIndex(o => o.id === order.id);
    
    if (orderIndex === -1) {
      clearInterval(interval);
      return;
    }

    const currentOrder = global.activeOrders[orderIndex];
    
    if (currentOrder.delivered >= currentOrder.quantity) {
      currentOrder.status = 'completed';
      currentOrder.progress = 100;
      clearInterval(interval);
      return;
    }

    // Simulate realistic delivery progress
    const increment = Math.min(
      Math.floor(Math.random() * 10) + 1,
      currentOrder.quantity - currentOrder.delivered
    );

    currentOrder.delivered += increment;
    currentOrder.progress = Math.floor((currentOrder.delivered / currentOrder.quantity) * 100);
    currentOrder.updatedAt = new Date().toISOString();

    if (currentOrder.delivered >= currentOrder.quantity) {
      currentOrder.status = 'completed';
      currentOrder.progress = 100;
      clearInterval(interval);
    }
  }, updateInterval);
};

// Get all active orders
exports.getAllOrders = (req, res) => {
  try {
    const { status, limit } = req.query;
    
    let orders = [...global.activeOrders];
    
    if (status) {
      orders = orders.filter(order => order.status === status);
    }
    
    if (limit) {
      orders = orders.slice(0, parseInt(limit));
    }

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// Get single order by ID
exports.getOrderById = (req, res) => {
  try {
    const { orderId } = req.params;
    const order = global.activeOrders.find(o => o.id === orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// Create new order
exports.createOrder = (req, res) => {
  try {
    const { username, quantity, service } = req.body;

    // Validation
    if (!username || !quantity) {
      return res.status(400).json({
        success: false,
        error: 'Username and quantity are required'
      });
    }

    if (quantity < 10 || quantity > 100000) {
      return res.status(400).json({
        success: false,
        error: 'Quantity must be between 10 and 100,000'
      });
    }

    // Instagram username validation
    const usernameRegex = /^[a-zA-Z0-9._]{1,30}$/;
    if (!usernameRegex.test(username)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Instagram username format'
      });
    }

    const newOrder = {
      id: uuidv4(),
      username: username.replace('@', ''),
      quantity: parseInt(quantity),
      delivered: 0,
      progress: 0,
      status: 'processing', // processing, in-progress, completed, cancelled
      service: service || 'Instagram Followers',
      price: (quantity * 0.01).toFixed(2), // $0.01 per follower
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      estimatedTime: `${Math.ceil(quantity / 100)} minutes`
    };

    global.activeOrders.push(newOrder);

    // Start processing order
    setTimeout(() => {
      const orderIndex = global.activeOrders.findIndex(o => o.id === newOrder.id);
      if (orderIndex !== -1) {
        global.activeOrders[orderIndex].status = 'in-progress';
        processOrder(global.activeOrders[orderIndex]);
      }
    }, 2000); // Start after 2 seconds

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: newOrder
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// Update order status
exports.updateOrderStatus = (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const validStatuses = ['processing', 'in-progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status'
      });
    }

    const orderIndex = global.activeOrders.findIndex(o => o.id === orderId);

    if (orderIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Order not found'
      });
    }

    global.activeOrders[orderIndex].status = status;
    global.activeOrders[orderIndex].updatedAt = new Date().toISOString();

    res.json({
      success: true,
      message: 'Order status updated',
      data: global.activeOrders[orderIndex]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// Cancel order
exports.cancelOrder = (req, res) => {
  try {
    const { orderId } = req.params;
    const orderIndex = global.activeOrders.findIndex(o => o.id === orderId);

    if (orderIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Order not found'
      });
    }

    const order = global.activeOrders[orderIndex];

    if (order.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot cancel completed order'
      });
    }

    global.activeOrders.splice(orderIndex, 1);

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      data: { id: orderId }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// Get order statistics
exports.getOrderStats = (req, res) => {
  try {
    const stats = {
      total: global.activeOrders.length,
      processing: global.activeOrders.filter(o => o.status === 'processing').length,
      inProgress: global.activeOrders.filter(o => o.status === 'in-progress').length,
      completed: global.activeOrders.filter(o => o.status === 'completed').length,
      cancelled: global.activeOrders.filter(o => o.status === 'cancelled').length,
      totalFollowersOrdered: global.activeOrders.reduce((sum, o) => sum + o.quantity, 0),
      totalFollowersDelivered: global.activeOrders.reduce((sum, o) => sum + o.delivered, 0)
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};