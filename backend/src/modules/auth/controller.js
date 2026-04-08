import * as authService from './service.js';

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const data = await authService.loginAdmin(email, password);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.message === 'Invalid email or password') {
      res.status(401).json({ success: false, error: 'Invalid email or password' });
    } else {
      next(error);
    }
  }
};
