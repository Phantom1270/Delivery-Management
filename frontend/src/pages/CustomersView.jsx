import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { Table } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Loader } from '../components/ui/Loader';

const CustomersView = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState(null);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers');
      setCustomers(res.data.data);
    } catch (e) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCustomers(); }, []);

  const openCreate = () => { setEditCustomer(null); setName(''); setModalOpen(true); };
  const openEdit = (c) => { setEditCustomer(c); setName(c.name); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setName(''); setEditCustomer(null); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Name is required');
    setSubmitting(true);
    try {
      if (editCustomer) {
        await api.put(`/customers/${editCustomer.customer_id}`, { name });
        toast.success('Customer updated!');
      } else {
        await api.post('/customers', { name });
        toast.success('Customer created!');
      }
      closeModal();
      fetchCustomers();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete customer "${c.name}"?`)) return;
    try {
      await api.delete(`/customers/${c.customer_id}`);
      toast.success('Customer deleted');
      fetchCustomers();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Delete failed');
    }
  };

  const columns = [
    { header: 'ID', accessor: 'customer_id' },
    { header: 'Name', accessor: 'name' },
    { header: 'Created At', accessor: 'created_at', render: (r) => new Date(r.created_at).toLocaleDateString() },
    {
      header: 'Actions', render: (r) => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(r)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600 transition-colors">
            <Pencil className="w-4 h-4" />
          </button>
          <button onClick={() => handleDelete(r)} className="p-1.5 rounded hover:bg-red-50 text-red-500 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-sm text-gray-500 mt-0.5">{customers.length} total customers</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1.5" /> Add Customer
        </Button>
      </div>

      {loading ? <Loader /> : <Table columns={columns} data={customers} searchKey="name" emptyMessage="No customers found" />}

      <Modal isOpen={modalOpen} onClose={closeModal} title={editCustomer ? 'Edit Customer' : 'Create Customer'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Acme Corp" required />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={closeModal} type="button">Cancel</Button>
            <Button type="submit" loading={submitting}>{editCustomer ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CustomersView;
