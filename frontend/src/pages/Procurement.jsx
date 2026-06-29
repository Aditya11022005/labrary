import React, { useEffect, useState } from 'react';
import { ShoppingCart, Plus, Trash2, Calendar, FileText, CheckCircle, Loader2 } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Procurement = () => {
  const [procurements, setProcurements] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [booksList, setBooksList] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal / Form state
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [invoiceForm, setInvoiceForm] = useState({
    invoiceNumber: '',
    supplierId: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    gst: 0,
    discount: 0,
    paymentStatus: 'Pending',
    remarks: '',
  });

  const [invoiceItems, setInvoiceItems] = useState([
    { bookId: '', quantity: 1, unitPrice: 0 },
  ]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const pRes = await api.get('/procurement');
      setProcurements(pRes.data.data || []);

      const sRes = await api.get('/procurement/suppliers');
      setSuppliers(sRes.data.data || []);

      const bRes = await api.get('/books');
      setBooksList(bRes.data.data || []);
    } catch (err) {
      toast.error('Failed to load procurement registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddItemRow = () => {
    setInvoiceItems([...invoiceItems, { bookId: '', quantity: 1, unitPrice: 0 }]);
  };

  const handleRemoveItemRow = (index) => {
    if (invoiceItems.length === 1) return;
    const items = [...invoiceItems];
    items.splice(index, 1);
    setInvoiceItems(items);
  };

  const handleItemChange = (index, field, value) => {
    const items = [...invoiceItems];
    items[index][field] = value;
    setInvoiceItems(items);
  };

  const calculateTotals = () => {
    let subTotal = 0;
    invoiceItems.forEach((item) => {
      subTotal += Number(item.quantity || 0) * Number(item.unitPrice || 0);
    });

    const discAmt = (subTotal * Number(invoiceForm.discount || 0)) / 100;
    const gstAmt = ((subTotal - discAmt) * Number(invoiceForm.gst || 0)) / 100;
    const totalAmount = subTotal - discAmt + gstAmt;

    return { subTotal, discAmt, gstAmt, totalAmount };
  };

  const handleInvoiceSubmit = async (e) => {
    e.preventDefault();
    if (!invoiceForm.supplierId) {
      toast.error('Please select a supplier');
      return;
    }
    
    // Validate items
    const invalidItem = invoiceItems.find((i) => !i.bookId || Number(i.quantity) <= 0 || Number(i.unitPrice) < 0);
    if (invalidItem) {
      toast.error('Please configure all items correctly with quantity and price');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...invoiceForm,
        items: invoiceItems,
      };

      const { data } = await api.post('/procurement', payload);
      if (data.success) {
        toast.success('Procurement entry added successfully! Stock updated.');
        setShowModal(false);
        fetchData();
        // Reset items
        setInvoiceItems([{ bookId: '', quantity: 1, unitPrice: 0 }]);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to register invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const { subTotal, totalAmount } = calculateTotals();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">Procurement</h1>
          <p className="text-sm text-muted-foreground mt-1">Register supplier invoices and automatically increment stock.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-4 py-2.5 rounded-xl text-xs hover-scale shadow-sm shadow-primary/20"
        >
          <Plus size={16} /> Add Purchase Invoice
        </button>
      </div>

      {/* Procurement table */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-muted rounded-xl"></div>
          <div className="h-48 bg-muted rounded-2xl"></div>
        </div>
      ) : procurements.length === 0 ? (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <ShoppingCart size={40} className="mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No purchase records registered yet.</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/10 border-b border-border">
                <tr className="text-xs text-muted-foreground uppercase font-bold">
                  <th className="p-4">Invoice #</th>
                  <th className="p-4">Supplier</th>
                  <th className="p-4">Purchase Date</th>
                  <th className="p-4">Items Count</th>
                  <th className="p-4">GST/Disc</th>
                  <th className="p-4">Total Amount</th>
                  <th className="p-4">Payment Status</th>
                  <th className="p-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {procurements.map((proc) => (
                  <tr key={proc._id} className="hover:bg-muted/10 transition-colors">
                    <td className="p-4 font-mono font-bold text-primary">{proc.invoiceNumber}</td>
                    <td className="p-4 font-semibold text-foreground">{proc.supplier?.name}</td>
                    <td className="p-4 text-xs text-muted-foreground">
                      {new Date(proc.purchaseDate).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-xs">
                      {proc.items?.length || 0} unique items
                    </td>
                    <td className="p-4 text-xs text-muted-foreground">
                      G: {proc.gst}% / D: {proc.discount}%
                    </td>
                    <td className="p-4 font-bold text-foreground">₹{proc.totalAmount}</td>
                    <td className="p-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        proc.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' :
                        proc.paymentStatus === 'Partially Paid' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' :
                        'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300'
                      }`}>
                        {proc.paymentStatus}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-muted-foreground max-w-[120px] truncate">{proc.remarks || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Invoice Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative">
            <h2 className="text-xl font-bold font-display mb-6">Add Supplier Purchase Invoice</h2>

            <form onSubmit={handleInvoiceSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Invoice Number</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm"
                    value={invoiceForm.invoiceNumber}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Select Supplier</label>
                  <select
                    required
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm"
                    value={invoiceForm.supplierId}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, supplierId: e.target.value })}
                  >
                    <option value="">Choose Supplier</option>
                    {suppliers.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Invoice Date</label>
                  <input
                    type="date"
                    required
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm"
                    value={invoiceForm.purchaseDate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, purchaseDate: e.target.value })}
                  />
                </div>
              </div>

              {/* Dynamic Items list */}
              <h3 className="text-sm font-bold border-b border-border pb-1 mt-6 text-primary">Invoice Line Items</h3>
              <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                {invoiceItems.map((item, index) => (
                  <div key={index} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-muted/10 p-3 rounded-xl border border-border">
                    <div className="sm:col-span-6 space-y-1">
                      <label className="text-[10px] font-bold text-muted-foreground">Book Title</label>
                      <select
                        required
                        className="w-full bg-card border border-border rounded-lg px-2 py-1.5 text-xs"
                        value={item.bookId}
                        onChange={(e) => handleItemChange(index, 'bookId', e.target.value)}
                      >
                        <option value="">Choose Book</option>
                        {booksList.map((b) => (
                          <option key={b._id} value={b._id}>
                            {b.title} ({b.bookCode})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[10px] font-bold text-muted-foreground">Qty</label>
                      <input
                        type="number"
                        min="1"
                        required
                        className="w-full bg-card border border-border rounded-lg px-2 py-1.5 text-xs"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))}
                      />
                    </div>

                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-[10px] font-bold text-muted-foreground">Unit Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        required
                        className="w-full bg-card border border-border rounded-lg px-2 py-1.5 text-xs"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(index, 'unitPrice', Number(e.target.value))}
                      />
                    </div>

                    <div className="sm:col-span-1 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(index)}
                        className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddItemRow}
                className="text-xs text-primary font-bold hover:underline flex items-center gap-1 mt-2"
              >
                + Add Item Row
              </button>

              {/* Taxation & discount */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">GST (%)</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm"
                    value={invoiceForm.gst}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, gst: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Discount (%)</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm"
                    value={invoiceForm.discount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, discount: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Payment Status</label>
                  <select
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm"
                    value={invoiceForm.paymentStatus}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, paymentStatus: e.target.value })}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                    <option value="Partially Paid">Partially Paid</option>
                  </select>
                </div>

                <div className="bg-muted/10 p-4 border border-border rounded-2xl flex flex-col justify-center items-end">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">Invoice Total</span>
                  <span className="text-lg font-bold text-primary">₹{totalAmount}</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Remarks</label>
                <textarea
                  placeholder="Payment receipt details or tracking details..."
                  className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm h-16"
                  value={invoiceForm.remarks}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, remarks: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-border mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-border hover:bg-muted text-foreground font-semibold rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl text-xs hover-scale transition-colors"
                >
                  {submitting ? <Loader2 className="animate-spin" size={14} /> : 'Post Purchase Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Procurement;
