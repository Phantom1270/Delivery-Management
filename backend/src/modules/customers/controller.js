import * as customerService from './service.js';

export const getCustomers = async (req, res, next) => {
  try {
    const data = await customerService.getAllCustomers();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createCustomer = async (req, res, next) => {
  try {
    const { name } = req.body;
    const data = await customerService.createCustomer(name);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    // Check if exists
    const existing = await customerService.getCustomerById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    const data = await customerService.updateCustomer(id, name);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const deleteCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await customerService.getCustomerById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }
    await customerService.deleteCustomer(id);
    res.status(200).json({ success: true, message: 'Customer deleted' });
  } catch (error) {
    next(error);
  }
};
