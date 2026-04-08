import * as warehouseService from './service.js';

export const getWarehouses = async (req, res, next) => {
  try {
    const data = await warehouseService.getAllWarehouses();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createWarehouse = async (req, res, next) => {
  try {
    const { location } = req.body;
    const data = await warehouseService.createWarehouse(location);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
