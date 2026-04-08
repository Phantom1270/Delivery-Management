import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { Table } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { SelectBox } from '../components/ui/SelectBox';
import { Loader } from '../components/ui/Loader';

const InventoryView = () => {
  const [inventory, setInventory] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [warehouseModalOpen, setWarehouseModalOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [changeQty, setChangeQty] = useState('');
  const [warehouseLocation, setWarehouseLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [inv, p, w] = await Promise.all([
        api.get('/inventory'),
        api.get('/products'),
        api.get('/warehouses'),
      ]);
      setInventory(inv.data.data);
      setProducts(p.data.data);
      setWarehouses(w.data.data);
    } catch (e) {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleUpdateStock = async (e) => {
    e.preventDefault();
    if (!selectedProduct || !selectedWarehouse || changeQty === '') {
      return toast.error('All fields required');
    }
    setSubmitting(true);
    try {
      await api.put('/inventory/update-stock', {
        product_id: parseInt(selectedProduct),
        warehouse_id: parseInt(selectedWarehouse),
        change_quantity: parseInt(changeQty),
      });
      toast.success('Stock updated!');
      setModalOpen(false);
      setSelectedProduct(''); setSelectedWarehouse(''); setChangeQty('');
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateWarehouse = async (e) => {
    e.preventDefault();
    if (!warehouseLocation.trim()) return toast.error('Location required');
    setSubmitting(true);
    try {
      await api.post('/warehouses', { location: warehouseLocation });
      toast.success('Warehouse added!');
      setWarehouseLocation('');
      setWarehouseModalOpen(false);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const getProductName = (id) => products.find(p => p.product_id === id)?.name || `Product #${id}`;
  const getWarehouseName = (id) => warehouses.find(w => w.warehouse_id === id)?.location || `Warehouse #${id}`;

  const columns = [
    { header: 'Inventory ID', accessor: 'inventory_id' },
    { header: 'Product', accessor: 'product_id', render: (r) => getProductName(r.product_id) },
    { header: 'Warehouse', accessor: 'warehouse_id', render: (r) => getWarehouseName(r.warehouse_id) },
    {
      header: 'Stock', accessor: 'stock_quantity', render: (r) => (
        <span className={`font-semibold ${r.stock_quantity <= 5 ? 'text-red-500' : 'text-green-600'}`}>
          {r.stock_quantity}
        </span>
      )
    },
    { header: 'Last Updated', accessor: 'updated_at', render: (r) => new Date(r.updated_at).toLocaleString() },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
          <p className="text-sm text-gray-500 mt-0.5">{inventory.length} inventory lines</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setWarehouseModalOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" /> Add Warehouse
          </Button>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" /> Update Stock
          </Button>
        </div>
      </div>

      {loading ? <Loader /> : <Table columns={columns} data={inventory} searchable={false} emptyMessage="No inventory records yet" />}

      {/* Update Stock Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Update Stock">
        <form onSubmit={handleUpdateStock} className="space-y-4">
          <SelectBox
            label="Product"
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            options={products.map(p => ({ id: p.product_id, name: p.name }))}
            placeholder="Select a product"
            required
          />
          <SelectBox
            label="Warehouse"
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
            options={warehouses.map(w => ({ id: w.warehouse_id, name: w.location }))}
            placeholder="Select a warehouse"
            required
          />
          <Input
            label="Change Quantity (positive to add, negative to reduce)"
            type="number"
            value={changeQty}
            onChange={(e) => setChangeQty(e.target.value)}
            placeholder="e.g. 50 or -10"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} type="button">Cancel</Button>
            <Button type="submit" loading={submitting}>Update</Button>
          </div>
        </form>
      </Modal>

      {/* Add Warehouse Modal */}
      <Modal isOpen={warehouseModalOpen} onClose={() => setWarehouseModalOpen(false)} title="Add Warehouse">
        <form onSubmit={handleCreateWarehouse} className="space-y-4">
          <Input label="Location" value={warehouseLocation} onChange={(e) => setWarehouseLocation(e.target.value)} placeholder="e.g. Mumbai Central Hub" required />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setWarehouseModalOpen(false)} type="button">Cancel</Button>
            <Button type="submit" loading={submitting}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InventoryView;
