import React, { useEffect, useState } from 'react';
import { Users, ShoppingBag, Truck, Warehouse, TrendingUp } from 'lucide-react';
import api from '../utils/api';
import { Loader } from '../components/ui/Loader';

const StatCard = ({ icon, label, value, color }) => (
  <div className={`bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex items-center gap-4`}>
    <div className={`p-3 rounded-xl ${color}`}>{icon}</div>
    <div>
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className="text-3xl font-bold text-gray-800 mt-0.5">{value}</p>
    </div>
  </div>
);

const DashboardOverview = () => {
  const [stats, setStats] = useState({ customers: 0, orders: 0, shipments: 0, inventory: 0 });
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentShipments, setRecentShipments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [c, o, s, inv] = await Promise.all([
          api.get('/customers'),
          api.get('/orders'),
          api.get('/shipments'),
          api.get('/inventory'),
        ]);
        setStats({
          customers: c.data.data.length,
          orders: o.data.data.length,
          shipments: s.data.data.length,
          inventory: inv.data.data.length,
        });
        setRecentOrders(o.data.data.slice(0, 5));
        setRecentShipments(s.data.data.slice(0, 5));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const statusBadge = (status) => {
    const map = {
      pending:   'bg-gray-100   text-gray-700',
      confirmed: 'bg-blue-100   text-blue-700',
      shipped:   'bg-yellow-100 text-yellow-800',
      delivered: 'bg-green-100  text-green-800',
      completed: 'bg-purple-100 text-purple-800',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${map[status] || 'bg-gray-100 text-gray-700'}`}>
        {status}
      </span>
    );
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Overview</h1>
        <p className="text-gray-500 text-sm mt-1">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-6 h-6 text-blue-600" />} label="Total Customers" value={stats.customers} color="bg-blue-50" />
        <StatCard icon={<ShoppingBag className="w-6 h-6 text-purple-600" />} label="Total Orders" value={stats.orders} color="bg-purple-50" />
        <StatCard icon={<Truck className="w-6 h-6 text-green-600" />} label="Total Shipments" value={stats.shipments} color="bg-green-50" />
        <StatCard icon={<Warehouse className="w-6 h-6 text-orange-600" />} label="Inventory Lines" value={stats.inventory} color="bg-orange-50" />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Recent Orders</h2>
            <TrendingUp className="w-4 h-4 text-gray-400" />
          </div>
          <div className="divide-y divide-gray-50">
            {recentOrders.length === 0 && (
              <p className="px-6 py-6 text-sm text-gray-400 italic">No orders yet</p>
            )}
            {recentOrders.map((o) => (
              <div key={o.order_id} className="px-6 py-3 flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-gray-800">Order #{o.order_id}</p>
                  <p className="text-xs text-gray-500">{o.customer_name || `Customer #${o.customer_id}`}</p>
                </div>
                {statusBadge(o.status)}
              </div>
            ))}
          </div>
        </div>

        {/* Recent Shipments */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Recent Shipments</h2>
            <Truck className="w-4 h-4 text-gray-400" />
          </div>
          <div className="divide-y divide-gray-50">
            {recentShipments.length === 0 && (
              <p className="px-6 py-6 text-sm text-gray-400 italic">No shipments yet</p>
            )}
            {recentShipments.map((s) => (
              <div key={s.shipment_id} className="px-6 py-3 flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-gray-800">Shipment #{s.shipment_id}</p>
                  <p className="text-xs text-gray-500">{new Date(s.shipment_date).toLocaleDateString()}</p>
                </div>
                {statusBadge(s.status)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
