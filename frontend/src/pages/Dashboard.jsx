import { useState, useEffect } from 'react';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';

const Dashboard = () => {
  const [data, setData] = useState({ customers: [], orders: [], shipments: [] });
  const socket = useSocket();

  const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  const fetchData = async () => {
    try {
      const [c, o, s] = await Promise.all([
        api.get('/customers'),
        api.get('/orders'),
        api.get('/shipments')
      ]);
      setData({ customers: c.data.data, orders: o.data.data, shipments: s.data.data });
    } catch (err) {
      console.error('Fetch error:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const createCustomer = async () => {
    const name = prompt('Enter customer name:');
    if (!name) return;
    try {
      await api.post('/customers', { name });
      fetchData();
    } catch (err) { alert(err.message); }
  };

  const createOrder = async () => {
    const customerId = prompt('Enter Customer ID:');
    const productId = prompt('Enter Product ID:');
    const qty = prompt('Enter Quantity:');
    if (!customerId || !productId || !qty) return;
    try {
      await api.post('/orders', {
        customer_id: parseInt(customerId),
        items: [{ product_id: parseInt(productId), quantity: parseInt(qty) }]
      });
      fetchData();
    } catch (err) { alert(err.response?.data?.error || err.message); }
  };

  const updateShipment = async () => {
    const shipmentId = prompt('Enter Shipment ID:');
    const status = prompt('Enter new status (pending, shipped, delivered):');
    if (!shipmentId || !status) return;
    try {
      await api.put(`/shipments/${shipmentId}/status`, { status });
      fetchData();
    } catch (err) { alert(err.response?.data?.error || err.message); }
  };

  return (
    <div style={{ padding: '2rem' }}>
      <h1>Dashboard</h1>
      <p><em>Check console for real-time Socket.IO events.</em></p>
      
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <button onClick={createCustomer}>Create Customer</button>
        <button onClick={createOrder}>Create Order</button>
        <button onClick={updateShipment}>Update Shipment Status</button>
        <button onClick={fetchData}>Refresh Data</button>
      </div>

      <div style={{ display: 'flex', gap: '2rem' }}>
        <div>
          <h2>Customers</h2>
          <pre>{JSON.stringify(data.customers, null, 2)}</pre>
        </div>
        <div>
          <h2>Orders</h2>
          <pre>{JSON.stringify(data.orders, null, 2)}</pre>
        </div>
        <div>
          <h2>Shipments</h2>
          <pre>{JSON.stringify(data.shipments, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
