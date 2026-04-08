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

const ProductsView = () => {
  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);

  const [vendorName, setVendorName] = useState('');
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [p, v] = await Promise.all([api.get('/products'), api.get('/vendors')]);
      setProducts(p.data.data);
      setVendors(v.data.data);
    } catch (e) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreateVendor = async (e) => {
    e.preventDefault();
    if (!vendorName.trim()) return toast.error('Vendor name required');
    setSubmitting(true);
    try {
      await api.post('/vendors', { name: vendorName });
      toast.success('Vendor created!');
      setVendorName('');
      setVendorModalOpen(false);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (!productName.trim() || !productPrice || !selectedVendorId) {
      return toast.error('All fields required');
    }
    setSubmitting(true);
    try {
      await api.post('/products', {
        name: productName,
        price: parseFloat(productPrice),
        vendor_id: parseInt(selectedVendorId),
      });
      toast.success('Product created!');
      setProductName(''); setProductPrice(''); setSelectedVendorId('');
      setProductModalOpen(false);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const vendorColumns = [
    { header: 'ID', accessor: 'vendor_id' },
    { header: 'Name', accessor: 'name' },
    { header: 'Created At', accessor: 'created_at', render: (r) => new Date(r.created_at).toLocaleDateString() },
  ];

  const productColumns = [
    { header: 'ID', accessor: 'product_id' },
    { header: 'Name', accessor: 'name' },
    { header: 'Price', accessor: 'price', render: (r) => `₹${parseFloat(r.price).toFixed(2)}` },
    { header: 'Vendor', accessor: 'vendor_id', render: (r) => {
      const v = vendors.find(v => v.vendor_id === r.vendor_id);
      return v ? v.name : `Vendor #${r.vendor_id}`;
    }},
    { header: 'Created At', accessor: 'created_at', render: (r) => new Date(r.created_at).toLocaleDateString() },
  ];

  return (
    <div className="space-y-8">
      {/* Vendors Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Products & Vendors</h1>
            <p className="text-sm text-gray-500 mt-0.5">{vendors.length} vendors · {products.length} products</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setVendorModalOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Add Vendor
            </Button>
            <Button onClick={() => setProductModalOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Add Product
            </Button>
          </div>
        </div>

        {loading ? <Loader /> : (
          <>
            <div>
              <h2 className="text-base font-semibold text-gray-700 mb-2">Vendors</h2>
              <Table columns={vendorColumns} data={vendors} searchKey="name" emptyMessage="No vendors yet" />
            </div>
            <div className="mt-6">
              <h2 className="text-base font-semibold text-gray-700 mb-2">Products</h2>
              <Table columns={productColumns} data={products} searchKey="name" emptyMessage="No products yet" />
            </div>
          </>
        )}
      </div>

      {/* Create Vendor Modal */}
      <Modal isOpen={vendorModalOpen} onClose={() => setVendorModalOpen(false)} title="Add Vendor">
        <form onSubmit={handleCreateVendor} className="space-y-4">
          <Input label="Vendor Name" value={vendorName} onChange={(e) => setVendorName(e.target.value)} placeholder="e.g. Global Supplies Ltd." required />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setVendorModalOpen(false)} type="button">Cancel</Button>
            <Button type="submit" loading={submitting}>Create</Button>
          </div>
        </form>
      </Modal>

      {/* Create Product Modal */}
      <Modal isOpen={productModalOpen} onClose={() => setProductModalOpen(false)} title="Add Product">
        <form onSubmit={handleCreateProduct} className="space-y-4">
          <Input label="Product Name" value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. Laptop Stand" required />
          <Input label="Price" type="number" value={productPrice} onChange={(e) => setProductPrice(e.target.value)} placeholder="e.g. 999.99" required />
          <SelectBox
            label="Vendor"
            value={selectedVendorId}
            onChange={(e) => setSelectedVendorId(e.target.value)}
            options={vendors.map((v) => ({ id: v.vendor_id, name: v.name }))}
            placeholder="Select a vendor"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setProductModalOpen(false)} type="button">Cancel</Button>
            <Button type="submit" loading={submitting}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProductsView;
