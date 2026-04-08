import * as shipmentService from './service.js';

export const getShipments = async (req, res, next) => {
  try {
    res.json({ success: true, data: await shipmentService.getAllShipments() });
  } catch (error) { next(error); }
};

export const createShipment = async (req, res, next) => {
  try {
    const { items } = req.body;
    const data = await shipmentService.createShipment(items);
    res.status(201).json({ success: true, data });
  } catch (error) {
    const isClient = ['Cannot ship', 'is already fully shipped', 'is not in order', 'at least one'].some(
      m => error.message?.includes(m)
    );
    if (isClient) return res.status(400).json({ success: false, error: error.message });
    next(error);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const data = await shipmentService.updateShipmentStatus(req.params.id, req.body.status);
    res.json({ success: true, data });
  } catch (error) {
    const isClient = ['Invalid status', 'not found', 'already delivered'].some(
      m => error.message?.includes(m)
    );
    if (isClient) return res.status(400).json({ success: false, error: error.message });
    next(error);
  }
};
