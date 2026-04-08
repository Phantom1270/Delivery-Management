import * as orderService from './service.js';

export const getOrders = async (req, res, next) => {
  try {
    res.json({ success: true, data: await orderService.getAllOrders() });
  } catch (error) { next(error); }
};

export const getActiveOrders = async (req, res, next) => {
  try {
    res.json({ success: true, data: await orderService.getActiveOrders() });
  } catch (error) { next(error); }
};

export const getOrderById = async (req, res, next) => {
  try {
    const data = await orderService.getOrderById(req.params.id);
    if (!data) return res.status(404).json({ success: false, error: 'Order not found' });
    res.json({ success: true, data });
  } catch (error) { next(error); }
};

export const getOrderItems = async (req, res, next) => {
  try {
    const data = await orderService.getOrderItems(req.params.id);
    res.json({ success: true, data });
  } catch (error) { next(error); }
};

export const createOrder = async (req, res, next) => {
  try {
    const { customer_id, items, address } = req.body;
    const data = await orderService.createOrder(customer_id, items, address || {});
    res.status(201).json({ success: true, data });
  } catch (error) {
    const isClient = ['not found', 'does not exist', 'Insufficient stock', 'Invalid status'].some(
      m => error.message?.includes(m)
    );
    if (isClient) return res.status(400).json({ success: false, error: error.message });
    next(error);
  }
};

export const updateOrder = async (req, res, next) => {
  try {
    const data = await orderService.updateOrderStatus(req.params.id, req.body.status);
    if (!data) return res.status(404).json({ success: false, error: 'Order not found' });
    res.json({ success: true, data });
  } catch (error) {
    if (error.message?.includes('Invalid status'))
      return res.status(400).json({ success: false, error: error.message });
    next(error);
  }
};

export const deleteOrder = async (req, res, next) => {
  try {
    await orderService.deleteOrder(req.params.id);
    res.json({ success: true, message: 'Order deleted and inventory restored' });
  } catch (error) {
    if (error.message === 'Order not found')
      return res.status(404).json({ success: false, error: error.message });
    next(error);
  }
};
