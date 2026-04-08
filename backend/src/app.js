import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler.js';

// Import route modules
import authRoutes from './modules/auth/routes.js';
import customerRoutes from './modules/customers/routes.js';
import orderRoutes from './modules/orders/routes.js';
import productRoutes from './modules/products/routes.js';
import inventoryRoutes from './modules/inventory/routes.js';
import shipmentRoutes from './modules/shipments/routes.js';
import vendorRoutes from './modules/vendors/routes.js';
import warehouseRoutes from './modules/warehouses/routes.js';

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/warehouses', warehouseRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).send('Server is running');
});

// Central Error Handler
app.use(errorHandler);

export default app;
