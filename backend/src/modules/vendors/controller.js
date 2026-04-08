import * as vendorService from './service.js';

export const getVendors = async (req, res, next) => {
  try {
    const data = await vendorService.getAllVendors();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createVendor = async (req, res, next) => {
  try {
    const { name } = req.body;
    const data = await vendorService.createVendor(name);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
