import * as inventoryService from './service.js';

export const getInventory = async (req, res, next) => {
  try {
    const { product_id, warehouse_id } = req.query;
    const data = await inventoryService.getInventory(
      product_id ? parseInt(product_id) : null,
      warehouse_id ? parseInt(warehouse_id) : null
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateStock = async (req, res, next) => {
  try {
    const { warehouse_id, product_id, change_quantity } = req.body;
    const data = await inventoryService.updateStock(warehouse_id, product_id, change_quantity);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.message === 'Stock cannot be negative') {
      return res.status(400).json({ success: false, error: error.message });
    }
    next(error);
  }
};
