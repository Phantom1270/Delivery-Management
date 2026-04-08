import React, { useEffect, useState } from 'react';
import { Plus, Trash2, MapPin } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { Table } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { SelectBox } from '../components/ui/SelectBox';
import { Loader } from '../components/ui/Loader';

// Exact status values allowed by DB CHECK constraint on orders table
const STATUS_COLORS = {
  pending:   'bg-gray-100    text-gray-600',
  confirmed: 'bg-blue-100   text-blue-700',
  shipped:   'bg-yellow-100 text-yellow-800',
  delivered: 'bg-green-100  text-green-800',
  cancelled: 'bg-red-100    text-red-700',
};

const StatusBadge = ({ status }) => (
  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-700'}`}>
    {status}
  </span>
);

const OrdersView = () => {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [orderItems, setOrderItems] = useState([{ product_id: '', quantity: 1 }]);
  const [address, setAddress] = useState({ street: '', city: '', pincode: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [o, c, p] = await Promise.all([
        api.get('/orders'),
        api.get('/customers'),
        api.get('/products'),
      ]);
      setOrders(o.data.data);
      setCustomers(c.data.data);
      setProducts(p.data.data);
    } catch (e) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const resetModal = () => {
    setSelectedCustomer('');
    setOrderItems([{ product_id: '', quantity: 1 }]);
    setAddress({ street: '', city: '', pincode: '' });
  };

  const openCreate = () => { resetModal(); setModalOpen(true); };

  const addItem = () => setOrderItems([...orderItems, { product_id: '', quantity: 1 }]);
  const removeItem = (idx) => setOrderItems(orderItems.filter((_, i) => i !== idx));
  const updateItem = (idx, field, val) => {
    const updated = [...orderItems];
    updated[idx][field] = val;
    setOrderItems(updated);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) return toast.error('Please select a customer');
    if (orderItems.some(i => !i.product_id)) return toast.error('Select a product for every line item');
    setSubmitting(true);
    try {
      await api.post('/orders', {
        customer_id: parseInt(selectedCustomer),
        items: orderItems.map(i => ({
          product_id: parseInt(i.product_id),
          quantity: parseInt(i.quantity),
        })),
        address: {
          street: address.street,
          city: address.city,
          pincode: address.pincode,
        },
      });
      toast.success('Order placed & confirmed!');
      setModalOpen(false);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to create order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (o) => {
    if (!window.confirm(`Delete Order #${o.order_id}? Stock will be restored if order was confirmed.`)) return;
    try {
      await api.delete(`/orders/${o.order_id}`);
      toast.success('Order deleted');
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Delete failed');
    }
  };

  const columns = [
    { header: 'Order ID', accessor: 'order_id' },
    {
      header: 'Customer',
      accessor: 'customer_name',
      render: (r) => (
        <span className="font-medium text-gray-800">{r.customer_name || `Customer #${r.customer_id}`}</span>
      ),
    },
    {
      header: 'Items',
      render: (r) => {
        const items = r.items?.filter(Boolean) || [];
        if (items.length === 0) return <span className="text-gray-400 italic">No items</span>;
        return (
          <div className="space-y-0.5">
            {items.slice(0, 2).map((it, i) => (
              <div key={i} className="text-xs text-gray-600">
                {it.product_name} × {it.quantity}
              </div>
            ))}
            {items.length > 2 && <div className="text-xs text-gray-400">+{items.length - 2} more</div>}
          </div>
        );
      },
    },
    { header: 'Status',  render: (r) => <StatusBadge status={r.status} /> },
    {
      header: 'Completion',
      render: (r) => {
        const items = r.items?.filter(Boolean) || [];
        if (!items.length) return <span className="text-gray-400">—</span>;
        const totalOrdered   = items.reduce((s, i) => s + parseInt(i.quantity), 0);
        const totalDelivered = items.reduce((s, i) => s + parseInt(i.delivered_quantity || 0), 0);
        const pct = totalOrdered > 0 ? Math.round((totalDelivered / totalOrdered) * 100) : 0;
        return (
          <div className="flex items-center gap-2">
            <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 rounded-full" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs text-gray-600">{pct}%</span>
          </div>
        );
      },
    },
    { header: 'Date', accessor: 'created_at', render: (r) => new Date(r.created_at).toLocaleDateString() },
    {
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-2">
          <button onClick={() => setDetailOrder(r)} className="text-xs px-2 py-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100 font-medium">
            View
          </button>
          {['pending', 'confirmed'].includes(r.status) && (
            <button onClick={() => handleDelete(r)} className="p-1.5 rounded hover:bg-red-50 text-red-400 transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500 mt-0.5">{orders.length} total orders</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1.5" /> Create Order
        </Button>
      </div>

      {/* Status legend */}
      <div className="flex flex-wrap gap-2 text-xs">
        {Object.entries(STATUS_COLORS).map(([s, cls]) => (
          <span key={s} className={`px-2.5 py-0.5 rounded-full font-medium ${cls}`}>{s}</span>
        ))}
      </div>

      {loading ? <Loader /> : (
        <Table columns={columns} data={orders} searchKey="customer_name" emptyMessage="No orders yet" />
      )}

      {/* Create Order Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create New Order">
        <form onSubmit={handleCreate} className="space-y-5">
          <SelectBox
            label="Customer"
            value={selectedCustomer}
            onChange={(e) => setSelectedCustomer(e.target.value)}
            options={customers.map(c => ({ id: c.customer_id, name: c.name }))}
            placeholder="Select a customer"
            required
          />

          {/* Address Section */}
          <div className="border border-gray-100 rounded-lg p-3 bg-gray-50 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
              <MapPin className="w-4 h-4" /> Delivery Address
              <span className="text-xs text-gray-400 font-normal">(optional)</span>
            </div>
            <Input
              label="Street"
              value={address.street}
              onChange={(e) => setAddress({ ...address, street: e.target.value })}
              placeholder="e.g. 12 MG Road"
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="City"
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
                placeholder="e.g. Chennai"
              />
              <Input
                label="Pincode"
                value={address.pincode}
                onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                placeholder="e.g. 600001"
              />
            </div>
            <p className="text-xs text-green-700 bg-green-50 rounded p-2">
              ✅ Address is now saved to the database (street, city, pincode columns).
            </p>
          </div>

          {/* Order Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">Order Items <span className="text-red-500">*</span></label>
              <button type="button" onClick={addItem} className="text-xs font-medium text-primary hover:underline flex items-center gap-1">
                <Plus className="w-3 h-3" /> Add Item
              </button>
            </div>
            <div className="space-y-2">
              {orderItems.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <SelectBox
                      value={item.product_id}
                      onChange={(e) => updateItem(idx, 'product_id', e.target.value)}
                      options={products.map(p => ({
                        id: p.product_id,
                        name: `${p.name} — ₹${parseFloat(p.price).toFixed(2)}`,
                      }))}
                      placeholder="Select product"
                    />
                  </div>
                  <div className="w-20">
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      className="w-full px-2 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                      placeholder="Qty"
                    />
                  </div>
                  {orderItems.length > 1 && (
                    <button type="button" onClick={() => removeItem(idx)} className="p-1.5 text-red-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} type="button">Cancel</Button>
            <Button type="submit" loading={submitting}>Place Order</Button>
          </div>
        </form>
      </Modal>

      {/* Order Detail Modal */}
      <Modal isOpen={!!detailOrder} onClose={() => setDetailOrder(null)} title={`Order #${detailOrder?.order_id} Details`}>
        {detailOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-500">Customer</span><p className="font-semibold">{detailOrder.customer_name}</p></div>
              <div><span className="text-gray-500">Status</span><div className="mt-0.5"><StatusBadge status={detailOrder.status} /></div></div>
              <div><span className="text-gray-500">Order Date</span><p>{new Date(detailOrder.created_at).toLocaleString()}</p></div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Items</p>
              <div className="border border-gray-100 rounded-lg divide-y">
                {(detailOrder.items?.filter(Boolean) || []).map((item, i) => (
                  <div key={i} className="px-4 py-2.5 text-sm">
                    <div className="flex justify-between items-center">
                      <p className="font-medium text-gray-800">{item.product_name}</p>
                      <span className="font-semibold text-gray-700">× {item.quantity}</span>
                    </div>
                    <div className="flex gap-4 mt-1 text-xs text-gray-500">
                      <span>Shipped: <strong className="text-blue-600">{item.shipped_quantity ?? 0}</strong></span>
                      <span>Delivered: <strong className="text-green-600">{item.delivered_quantity ?? 0}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default OrdersView;
