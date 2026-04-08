import * as productService from './service.js';

export const getProducts = async (req, res, next) => {
  try {
    const data = await productService.getAllProducts();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const { name, price, vendor_id } = req.body;
    const data = await productService.createProduct(name, price, vendor_id);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
