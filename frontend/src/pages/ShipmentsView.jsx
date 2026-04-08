import React, { useEffect, useState, useCallback } from 'react';
import { Plus, RefreshCcw, Eye, ChevronRight, ChevronLeft, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { Table } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { SelectBox } from '../components/ui/SelectBox';
import { Loader } from '../components/ui/Loader';

// ── Constants ────────────────────────────────────────────────────────────────
const SHIPMENT_STATUSES = ['pending', 'dispatched', 'in_transit', 'delivered'];

const SHIP_STATUS_COLORS = {
  pending:    'bg-gray-100    text-gray-700',
  dispatched: 'bg-blue-100   text-blue-700',
  in_transit: 'bg-yellow-100 text-yellow-800',
  delivered:  'bg-green-100  text-green-700',
};

const ORDER_STATUS_COLORS = {
  pending:   'bg-gray-100    text-gray-600',
  confirmed: 'bg-blue-100   text-blue-700',
  shipped:   'bg-yellow-100 text-yellow-800',
  delivered: 'bg-green-100  text-green-700',
  cancelled: 'bg-red-100    text-red-700',
};

const StatusBadge = ({ status, colorMap }) => (
  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap
    ${(colorMap || SHIP_STATUS_COLORS)[status] || 'bg-gray-100 text-gray-600'}`}>
    {status?.replace('_', ' ')}
  </span>
);

// ── Main Component ────────────────────────────────────────────────────────────
const ShipmentsView = () => {
  const [shipments, setShipments]       = useState([]);
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading]           = useState(true);

  // Create wizard state
  const [wizardOpen, setWizardOpen]         = useState(false);
  const [wizardStep, setWizardStep]         = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [orderItems, setOrderItems]         = useState([]);
  const [itemsLoading, setItemsLoading]     = useState(false);
  const [quantities, setQuantities]         = useState({}); // { order_item_id: qty }
  const [submitting, setSubmitting]         = useState(false);

  // Status update modal
  const [statusModalOpen, setStatusModalOpen]   = useState(false);
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [newStatus, setNewStatus]               = useState('');

  // Detail modal
  const [detailShipment, setDetailShipment] = useState(null);

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const [s, o] = await Promise.all([
        api.get('/shipments'),
        api.get('/orders/active'),
      ]);
      setShipments(s.data.data);
      setActiveOrders(o.data.data);
    } catch (e) {
      toast.error('Failed to load shipments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Fetch order items when order is selected ───────────────────────────────
  const fetchOrderItems = useCallback(async (orderId) => {
    if (!orderId) { setOrderItems([]); setQuantities({}); return; }
    setItemsLoading(true);
    try {
      const res = await api.get(`/orders/${orderId}/items`);
      const items = res.data.data;
      setOrderItems(items);
      // Initialise quantities to 0 for shippable items
      const init = {};
      items.forEach(it => {
        const remaining = parseInt(it.remaining_quantity);
        if (remaining > 0) init[it.order_item_id] = 0;
      });
      setQuantities(init);
    } catch (e) {
      toast.error('Failed to fetch order items');
    } finally {
      setItemsLoading(false);
    }
  }, []);

  const handleOrderSelect = (e) => {
    setSelectedOrderId(e.target.value);
    fetchOrderItems(e.target.value);
  };

  // ── Wizard helpers ─────────────────────────────────────────────────────────
  const openWizard = () => {
    setSelectedOrderId('');
    setOrderItems([]);
    setQuantities({});
    setWizardStep(1);
    setWizardOpen(true);
  };

  const goToStep2 = () => {
    if (!selectedOrderId) return toast.error('Select an order first');
    if (orderItems.length === 0) return toast.error('No items loaded');
    const shippable = orderItems.filter(it => parseInt(it.remaining_quantity) > 0);
    if (shippable.length === 0) return toast.error('All items in this order are already fully shipped');
    setWizardStep(2);
  };

  const updateQty = (order_item_id, value) => {
    const item = orderItems.find(i => i.order_item_id === order_item_id);
    const remaining = parseInt(item?.remaining_quantity || 0);
    const clamped = Math.max(0, Math.min(parseInt(value) || 0, remaining));
    setQuantities(prev => ({ ...prev, [order_item_id]: clamped }));
  };

  // ── Submit create shipment ─────────────────────────────────────────────────
  const handleCreate = async () => {
    const items = orderItems
      .filter(it => quantities[it.order_item_id] > 0)
      .map(it => ({
        order_id:        parseInt(selectedOrderId),
        product_id:      it.product_id,
        quantity_to_ship: quantities[it.order_item_id],
      }));

    if (items.length === 0) return toast.error('Enter at least one quantity > 0');

    setSubmitting(true);
    try {
      await api.post('/shipments', { items });
      toast.success('Shipment created! Order status updated.');
      setWizardOpen(false);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to create shipment');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Status update ──────────────────────────────────────────────────────────
  const openStatusModal = (shipment) => {
    setSelectedShipment(shipment);
    setNewStatus(shipment.status);
    setStatusModalOpen(true);
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.patch(`/shipments/${selectedShipment.shipment_id}/status`, { status: newStatus });
      toast.success(
        newStatus === 'delivered'
          ? 'Delivered! Order completion will be updated automatically.'
          : `Status → ${newStatus}`
      );
      setStatusModalOpen(false);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Table columns ──────────────────────────────────────────────────────────
  const columns = [
    { header: 'ID',     accessor: 'shipment_id' },
    { header: 'Status', render: (r) => <StatusBadge status={r.status} colorMap={SHIP_STATUS_COLORS} /> },
    {
      header: 'Products',
      render: (r) => {
        const its = r.items?.filter(Boolean) || [];
        if (!its.length) return <span className="text-gray-400 italic">—</span>;
        return (
          <div className="space-y-0.5">
            {its.slice(0, 2).map((it, i) => (
              <div key={i} className="text-xs text-gray-600">
                {it.product_name} × {it.shipped_quantity}
              </div>
            ))}
            {its.length > 2 && <div className="text-xs text-gray-400">+{its.length - 2} more</div>}
          </div>
        );
      },
    },
    {
      header: 'Orders',
      render: (r) => {
        const ids = [...new Set((r.items?.filter(Boolean) || []).map(i => i.order_id))];
        return <span className="text-xs text-gray-600">{ids.map(id => `#${id}`).join(', ') || '—'}</span>;
      },
    },
    { header: 'Date', render: (r) => new Date(r.shipment_date).toLocaleDateString() },
    {
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-2">
          <button onClick={() => setDetailShipment(r)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500" title="Details">
            <Eye className="w-4 h-4" />
          </button>
          {r.status !== 'delivered' && (
            <button
              onClick={() => openStatusModal(r)}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs text-blue-600 hover:bg-blue-50 font-medium"
            >
              <RefreshCcw className="w-3.5 h-3.5" /> Update
            </button>
          )}
        </div>
      ),
    },
  ];

  // ── Completion % helper ────────────────────────────────────────────────────
  const selectedOrder = activeOrders.find(o => String(o.order_id) === String(selectedOrderId));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Shipments</h1>
          <p className="text-sm text-gray-500 mt-0.5">{shipments.length} total shipments</p>
        </div>
        <Button onClick={openWizard}>
          <Plus className="w-4 h-4 mr-1.5" /> Create Shipment
        </Button>
      </div>

      {loading ? <Loader /> : (
        <Table columns={columns} data={shipments} searchable={false} emptyMessage="No shipments yet" />
      )}

      {/* ── Create Shipment Wizard ─────────────────────────────────────── */}
      <Modal isOpen={wizardOpen} onClose={() => setWizardOpen(false)} title="Create Shipment">
        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-5">
          {[1, 2].map((s) => (
            <React.Fragment key={s}>
              <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold
                ${wizardStep >= s ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}>
                {s}
              </div>
              <span className={`text-xs ${wizardStep >= s ? 'text-gray-800 font-medium' : 'text-gray-400'}`}>
                {s === 1 ? 'Select Order' : 'Choose Quantities'}
              </span>
              {s < 2 && <div className="flex-1 h-px bg-gray-200 mx-1" />}
            </React.Fragment>
          ))}
        </div>

        {/* Step 1 — Order selection */}
        {wizardStep === 1 && (
          <div className="space-y-4">
            {activeOrders.length === 0 ? (
              <div className="flex items-center gap-2 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-700">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                No active/shippable orders. Create a confirmed order first.
              </div>
            ) : (
              <SelectBox
                label="Select Order"
                value={selectedOrderId}
                onChange={handleOrderSelect}
                options={activeOrders.map(o => ({
                  id: o.order_id,
                  name: `#${o.order_id} — ${o.customer_name} (${o.status})`,
                }))}
                placeholder="Choose an order..."
                required
              />
            )}

            {selectedOrderId && itemsLoading && (
              <div className="flex items-center gap-2 text-sm text-gray-500 py-2">
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                Loading order items...
              </div>
            )}

            {selectedOrderId && !itemsLoading && selectedOrder && (
              <div className="p-3 bg-blue-50 rounded-lg text-sm">
                <p className="font-medium text-blue-800">{selectedOrder.customer_name}</p>
                <p className="text-blue-600 mt-0.5">
                  {orderItems.length} item type{orderItems.length !== 1 ? 's' : ''} ·{' '}
                  <StatusBadge status={selectedOrder.status} colorMap={ORDER_STATUS_COLORS} />
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setWizardOpen(false)} type="button">Cancel</Button>
              <Button onClick={goToStep2} disabled={!selectedOrderId || itemsLoading}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2 — Quantity selection */}
        {wizardStep === 2 && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {['Product', 'Ordered', 'Shipped', 'Remaining', 'Ship Now'].map(h => (
                      <th key={h} className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orderItems.map(item => {
                    const remaining = parseInt(item.remaining_quantity);
                    const fullyShipped = remaining <= 0;
                    return (
                      <tr key={item.order_item_id} className={fullyShipped ? 'bg-gray-50 opacity-60' : ''}>
                        <td className="px-3 py-2.5 font-medium text-gray-800">
                          {item.product_name}
                          {fullyShipped && (
                            <span className="ml-1.5 text-xs font-normal text-green-600">✓ fully shipped</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-center text-gray-600">{item.quantity}</td>
                        <td className="px-3 py-2.5 text-center text-blue-600 font-medium">{item.shipped_quantity}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span className={remaining > 0 ? 'text-orange-600 font-semibold' : 'text-gray-400'}>
                            {remaining}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          {fullyShipped ? (
                            <span className="text-gray-400 text-xs italic">—</span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              max={remaining}
                              value={quantities[item.order_item_id] ?? 0}
                              onChange={(e) => updateQty(item.order_item_id, e.target.value)}
                              className="w-20 px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none
                                         focus:ring-2 focus:ring-primary text-sm text-center"
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-lg text-xs text-gray-500">
              ℹ️ Only enter quantities for items you want in this shipment. Leave as 0 to skip (partial shipment allowed).
            </div>

            <div className="flex justify-between gap-2 pt-2">
              <Button variant="secondary" onClick={() => setWizardStep(1)} type="button">
                <ChevronLeft className="w-4 h-4 mr-1" /> Back
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setWizardOpen(false)} type="button">Cancel</Button>
                <Button onClick={handleCreate} loading={submitting}>Dispatch Shipment</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Update Status Modal ────────────────────────────────────────── */}
      <Modal isOpen={statusModalOpen} onClose={() => setStatusModalOpen(false)}
             title={`Shipment #${selectedShipment?.shipment_id} — Update Status`}>
        <form onSubmit={handleUpdateStatus} className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
            <span className="text-sm text-gray-500">Current:</span>
            <StatusBadge status={selectedShipment?.status} />
          </div>
          <SelectBox
            label="New Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            options={SHIPMENT_STATUSES.map(s => ({ id: s, name: s.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) }))}
            placeholder="Select status"
            required
          />
          {newStatus === 'delivered' && (
            <div className="p-3 bg-green-50 rounded-lg text-sm text-green-700">
              ✅ Marking delivered will update{' '}
              <strong>delivered_quantity</strong> on all order items and may automatically
              complete linked orders.
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setStatusModalOpen(false)} type="button">Cancel</Button>
            <Button type="submit" loading={submitting}>Save Status</Button>
          </div>
        </form>
      </Modal>

      {/* ── Detail Modal ───────────────────────────────────────────────── */}
      <Modal isOpen={!!detailShipment} onClose={() => setDetailShipment(null)}
             title={`Shipment #${detailShipment?.shipment_id}`}>
        {detailShipment && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-500">Status</span>
                <div className="mt-1"><StatusBadge status={detailShipment.status} /></div>
              </div>
              <div>
                <span className="text-gray-500">Date</span>
                <p className="font-medium mt-0.5">{new Date(detailShipment.shipment_date).toLocaleString()}</p>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-2">Items</p>
              <div className="divide-y border border-gray-100 rounded-lg">
                {(detailShipment.items?.filter(Boolean) || []).map((it, i) => (
                  <div key={i} className="px-4 py-2.5 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{it.product_name}</p>
                      <p className="text-xs text-gray-500">Order #{it.order_id}</p>
                    </div>
                    <span className="font-semibold text-sm text-gray-700">× {it.shipped_quantity}</span>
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

export default ShipmentsView;
