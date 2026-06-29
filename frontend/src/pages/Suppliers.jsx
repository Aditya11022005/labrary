import React, { useEffect, useState } from 'react';
import { Truck, Plus, Edit2, Trash2, Mail, Phone, MapPin, Loader2 } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    gstNumber: '',
  });

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isLibrarian = user.role === 'librarian';

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/procurement/suppliers');
      if (data.success) {
        setSuppliers(data.data);
      }
    } catch (err) {
      toast.error('Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleCreateClick = () => {
    setEditingSupplier(null);
    setFormData({
      name: '',
      contactPerson: '',
      email: '',
      phone: '',
      address: '',
      gstNumber: '',
    });
    setShowModal(true);
  };

  const handleEditClick = (supplier) => {
    setEditingSupplier(supplier);
    setFormData({
      name: supplier.name,
      contactPerson: supplier.contactPerson || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      gstNumber: supplier.gstNumber || '',
    });
    setShowModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingSupplier) {
        const { data } = await api.put(`/procurement/suppliers/${editingSupplier._id}`, formData);
        if (data.success) {
          toast.success('Supplier updated successfully');
          fetchSuppliers();
          setShowModal(false);
        }
      } else {
        const { data } = await api.post('/procurement/suppliers', formData);
        if (data.success) {
          toast.success('Supplier added successfully');
          fetchSuppliers();
          setShowModal(false);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit form');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) return;
    try {
      const { data } = await api.delete(`/procurement/suppliers/${id}`);
      if (data.success) {
        toast.success(data.message);
        fetchSuppliers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete supplier');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">Suppliers</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage library print suppliers, purchase channels, and contracts.</p>
        </div>
        <button
          onClick={handleCreateClick}
          className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-4 py-2.5 rounded-xl text-xs hover-scale shadow-sm shadow-primary/20"
        >
          <Plus size={16} /> Add Supplier
        </button>
      </div>

      {/* Supplier Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border border-border h-48 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : suppliers.length === 0 ? (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <Truck size={40} className="mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No suppliers configured.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {suppliers.map((supplier) => (
            <div key={supplier._id} className="bg-card border border-border rounded-2xl p-5 flex flex-col justify-between hover-lift">
              <div>
                <div className="flex justify-between items-start gap-2 mb-3">
                  <h3 className="font-bold text-base text-foreground leading-tight">{supplier.name}</h3>
                  {supplier.gstNumber && (
                    <span className="text-[9px] font-mono font-bold bg-muted px-2 py-0.5 rounded text-muted-foreground">
                      GST: {supplier.gstNumber}
                    </span>
                  )}
                </div>

                <p className="text-xs text-muted-foreground mb-4">Contact: {supplier.contactPerson || 'N/A'}</p>

                <div className="space-y-1.5 text-xs text-muted-foreground">
                  {supplier.email && (
                    <div className="flex items-center gap-2">
                      <Mail size={13} />
                      <span className="truncate">{supplier.email}</span>
                    </div>
                  )}
                  {supplier.phone && (
                    <div className="flex items-center gap-2">
                      <Phone size={13} />
                      <span>{supplier.phone}</span>
                    </div>
                  )}
                  {supplier.address && (
                    <div className="flex items-start gap-2">
                      <MapPin size={13} className="mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-2">{supplier.address}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-border flex justify-end gap-2">
                <button
                  onClick={() => handleEditClick(supplier)}
                  className="p-1.5 bg-muted hover:bg-muted-foreground/10 text-foreground rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                >
                  <Edit2 size={12} /> Edit
                </button>
                {isLibrarian && (
                  <button
                    onClick={() => handleDeleteClick(supplier._id)}
                    className="p-1.5 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-lg transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Supplier Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-md p-6 shadow-2xl relative">
            <h2 className="text-lg font-bold font-display mb-4">
              {editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}
            </h2>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Supplier Name</label>
                <input
                  type="text"
                  required
                  name="name"
                  className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                  value={formData.name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Contact Person</label>
                  <input
                    type="text"
                    name="contactPerson"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                    value={formData.contactPerson}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">GST Number</label>
                  <input
                    type="text"
                    name="gstNumber"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                    value={formData.gstNumber}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Email</label>
                  <input
                    type="email"
                    name="email"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                    value={formData.email}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Phone</label>
                  <input
                    type="text"
                    name="phone"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                    value={formData.phone}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Address</label>
                <textarea
                  name="address"
                  className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm h-20"
                  value={formData.address}
                  onChange={handleInputChange}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-border hover:bg-muted text-foreground font-semibold rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl text-xs hover-scale transition-colors"
                >
                  {submitting ? <Loader2 className="animate-spin" size={14} /> : 'Save Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suppliers;
