import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Trash,
  CheckCircle,
  FileDown,
  Printer,
  ChevronRight,
  TrendingUp,
  Mail,
  User,
  ShoppingBag,
  Clock,
  DollarSign,
  FileSpreadsheet,
  X,
  BookOpen,
  ArrowRightLeft
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Sales = () => {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [sales, setSales] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [activeTab, setActiveTab] = useState('invoices'); // 'invoices' or 'quotes'
  const [loading, setLoading] = useState(true);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedQuote, setSelectedQuote] = useState(null);

  // New Invoice/Quote Form State
  const [clientType, setClientType] = useState('Member'); // 'Member' or 'Walk-in'
  const [memberSearch, setMemberSearch] = useState('');
  const [memberSuggestions, setMemberSuggestions] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [showMemberSuggestions, setShowMemberSuggestions] = useState(false);

  const [walkInClient, setWalkInClient] = useState({ name: '', email: '', phone: '', address: '' });
  const [items, setItems] = useState([]); // Array of { bookId, title, price, quantity, total }
  
  // Book selection for item row
  const [bookSearch, setBookSearch] = useState('');
  const [bookSuggestions, setBookSuggestions] = useState([]);
  const [showBookSuggestions, setShowBookSuggestions] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [itemPrice, setItemPrice] = useState('');
  const [itemQty, setItemQty] = useState(1);

  // Calculations
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [remarks, setRemarks] = useState('');
  const [validUntil, setValidUntil] = useState('');

  useEffect(() => {
    // Get current logged in user from localStorage
    const localUser = JSON.parse(localStorage.getItem('user'));
    if (localUser) {
      setUser(localUser);
      setIsAdmin(localUser.role === 'librarian' || localUser.role === 'staff');
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const sRes = await api.get('/sales');
      const qRes = await api.get('/sales/quotes/all');
      if (sRes.data.success) setSales(sRes.data.data);
      if (qRes.data.success) setQuotes(qRes.data.data);
    } catch (err) {
      toast.error('Failed to load Sales & Quotations');
    } finally {
      setLoading(false);
    }
  };

  // Search Auto-suggest members
  useEffect(() => {
    if (!memberSearch.trim() || clientType !== 'Member') {
      setMemberSuggestions([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const { data } = await api.get(`/members?search=${memberSearch}`);
        if (data.success) {
          setMemberSuggestions(data.data.slice(0, 5));
        }
      } catch (err) {
        console.error(err);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [memberSearch, clientType]);

  // Search Auto-suggest books
  useEffect(() => {
    if (!bookSearch.trim()) {
      setBookSuggestions([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const { data } = await api.get(`/books?search=${bookSearch}`);
        if (data.success) {
          setBookSuggestions(data.data.slice(0, 5));
        }
      } catch (err) {
        console.error(err);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [bookSearch]);

  const handleAddRowItem = () => {
    if (!selectedBook && !bookSearch.trim()) {
      toast.error('Please select or write an item title');
      return;
    }
    if (!itemPrice || Number(itemPrice) <= 0) {
      toast.error('Please enter a valid price');
      return;
    }

    const title = selectedBook ? selectedBook.title : bookSearch;
    const bookId = selectedBook ? selectedBook._id : null;
    const price = Number(itemPrice);
    const quantity = Number(itemQty) || 1;

    setItems([...items, {
      book: bookId,
      title,
      price,
      quantity,
      total: price * quantity
    }]);

    // Reset item input row
    setSelectedBook(null);
    setBookSearch('');
    setItemPrice('');
    setItemQty(1);
  };

  const handleRemoveRowItem = (index) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  // Calculations Helper
  const getSubtotal = () => items.reduce((sum, item) => sum + item.total, 0);
  const getTotalAmount = () => getSubtotal() - Number(discount) + Number(tax);

  // Submit Sale/Invoice
  const handleSaveInvoice = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error('Please add at least one item to the invoice');
      return;
    }
    if (clientType === 'Member' && !selectedMember) {
      toast.error('Please select a member');
      return;
    }
    if (clientType === 'Walk-in' && !walkInClient.name) {
      toast.error('Please fill in Client Name');
      return;
    }

    try {
      const payload = {
        clientType,
        member: selectedMember?._id,
        walkInClient,
        items,
        discount: Number(discount),
        tax: Number(tax),
        paymentMethod,
        paymentStatus,
        status: 'Completed',
        remarks
      };

      const { data } = await api.post('/sales', payload);
      if (data.success) {
        toast.success('Sale Invoice created successfully!');
        setShowInvoiceModal(false);
        resetForm();
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate invoice');
    }
  };

  // Submit Quote
  const handleSaveQuote = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error('Please add at least one item to the quotation');
      return;
    }
    if (clientType === 'Member' && !selectedMember) {
      toast.error('Please select a member');
      return;
    }
    if (clientType === 'Walk-in' && !walkInClient.name) {
      toast.error('Please fill in Client Name');
      return;
    }

    try {
      const payload = {
        clientType,
        member: selectedMember?._id,
        walkInClient,
        items: items.map(i => ({ ...i, proposedPrice: i.price })), // Map key for quote schema
        discount: Number(discount),
        validUntil: validUntil || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        remarks
      };

      const { data } = await api.post('/sales/quotes/create', payload);
      if (data.success) {
        toast.success('Quotation generated successfully!');
        setShowQuoteModal(false);
        resetForm();
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create quotation');
    }
  };

  // Convert Quote to Sale
  const handleConvertQuote = async (quoteId) => {
    if (!window.confirm('Convert this quote into a paid completed invoice?')) return;
    try {
      const { data } = await api.post(`/sales/quotes/${quoteId}/convert`);
      if (data.success) {
        toast.success('Converted to completed invoice successfully!');
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to convert quotation');
    }
  };

  const resetForm = () => {
    setClientType('Member');
    setMemberSearch('');
    setSelectedMember(null);
    setWalkInClient({ name: '', email: '', phone: '', address: '' });
    setItems([]);
    setDiscount(0);
    setTax(0);
    setPaymentMethod('Cash');
    setPaymentStatus('Paid');
    setRemarks('');
    setValidUntil('');
  };

  // Filter logs based on search
  const filteredSales = sales.filter(s => {
    const clientName = s.clientType === 'Member' ? s.member?.name : s.walkInClient?.name;
    return (
      s.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (clientName && clientName.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  const filteredQuotes = quotes.filter(q => {
    const clientName = q.clientType === 'Member' ? q.member?.name : q.walkInClient?.name;
    return (
      q.quoteNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (clientName && clientName.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  // Export List as JSON
  const handleExportData = () => {
    const dataToExport = activeTab === 'invoices' ? sales : quotes;
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTab}_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success('Data exported successfully!');
  };

  // Print Invoice/Quote Helper
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">Sales & Quotations</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage library book sales, generate tax invoices, and create quotations.</p>
        </div>

        {isAdmin && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                resetForm();
                setShowQuoteModal(true);
              }}
              className="flex items-center gap-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-semibold px-4 py-2.5 rounded-xl text-xs hover-scale border border-indigo-500/20"
            >
              <Plus size={16} /> New Quote
            </button>
            <button
              onClick={() => {
                resetForm();
                setShowInvoiceModal(true);
              }}
              className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-4 py-2.5 rounded-xl text-xs hover-scale shadow-sm shadow-primary/20"
            >
              <Plus size={16} /> New Invoice
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-border flex gap-6 select-none overflow-x-auto whitespace-nowrap scrollbar-none print:hidden">
        <button
          onClick={() => setActiveTab('invoices')}
          className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${
            activeTab === 'invoices' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <ShoppingBag size={16} /> Sales Invoices ({sales.length})
        </button>
        <button
          onClick={() => setActiveTab('quotes')}
          className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${
            activeTab === 'quotes' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileText size={16} /> Quotations ({quotes.length})
        </button>
      </div>

      {/* Search and Export Row */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between print:hidden">
        <div className="relative flex-1 max-w-md w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder={activeTab === 'invoices' ? "Search invoice by client name or number..." : "Search quotation by client name or number..."}
            className="w-full bg-card border border-border rounded-xl py-2.5 pl-11 pr-4 text-sm focus:outline-none focus:border-primary text-foreground shadow-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <button
          onClick={handleExportData}
          className="flex items-center gap-2 border border-border bg-card hover:bg-muted text-foreground px-4 py-2.5 rounded-xl text-xs font-semibold shadow-sm transition-all"
        >
          <FileSpreadsheet size={16} className="text-emerald-500" /> Export JSON
        </button>
      </div>

      {/* Main Table Content */}
      {loading ? (
        <div className="text-center py-16 text-muted-foreground">Loading sales dashboard...</div>
      ) : activeTab === 'invoices' ? (
        // INVOICES TABLE
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm print:hidden">
          {filteredSales.length === 0 ? (
            <div className="text-center py-16 text-sm text-muted-foreground">No sales invoice records found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-muted/10 border-b border-border text-xs text-muted-foreground uppercase font-bold">
                  <tr>
                    <th className="p-4">Invoice #</th>
                    <th className="p-4">Client</th>
                    <th className="p-4">Items</th>
                    <th className="p-4">Total Amount</th>
                    <th className="p-4">Payment Method</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Date</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredSales.map((s) => (
                    <tr key={s._id} className="hover:bg-muted/10 transition-colors">
                      <td className="p-4 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">{s.invoiceNumber}</td>
                      <td className="p-4">
                        <span className="font-semibold text-foreground block">
                          {s.clientType === 'Member' ? s.member?.name : s.walkInClient?.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {s.clientType} {s.clientType === 'Member' && `• ${s.member?.membershipId}`}
                        </span>
                      </td>
                      <td className="p-4 text-xs font-medium max-w-xs truncate" title={s.items.map(i => `${i.title} (x${i.quantity})`).join(', ')}>
                        {s.items.map(i => `${i.title} (x${i.quantity})`).join(', ')}
                      </td>
                      <td className="p-4 font-bold text-foreground">₹{s.totalAmount}</td>
                      <td className="p-4 text-xs font-semibold">{s.paymentMethod}</td>
                      <td className="p-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600'
                        }`}>
                          {s.paymentStatus}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-muted-foreground">{new Date(s.createdAt).toLocaleDateString()}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setSelectedInvoice(s)}
                          className="p-1.5 bg-muted/65 hover:bg-primary/10 text-muted-foreground hover:text-primary rounded-lg transition-colors inline-flex items-center gap-1 text-[11px] font-bold"
                          title="View invoice details"
                        >
                          <Eye size={14} /> View Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        // QUOTATIONS TABLE
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm print:hidden">
          {filteredQuotes.length === 0 ? (
            <div className="text-center py-16 text-sm text-muted-foreground">No quotation records found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-muted/10 border-b border-border text-xs text-muted-foreground uppercase font-bold">
                  <tr>
                    <th className="p-4">Quotation #</th>
                    <th className="p-4">Client</th>
                    <th className="p-4">Items</th>
                    <th className="p-4">Total Amount</th>
                    <th className="p-4">Valid Until</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Date</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredQuotes.map((q) => (
                    <tr key={q._id} className="hover:bg-muted/10 transition-colors">
                      <td className="p-4 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">{q.quoteNumber}</td>
                      <td className="p-4">
                        <span className="font-semibold text-foreground block">
                          {q.clientType === 'Member' ? q.member?.name : q.walkInClient?.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {q.clientType} {q.clientType === 'Member' && `• ${q.member?.membershipId}`}
                        </span>
                      </td>
                      <td className="p-4 text-xs font-medium max-w-xs truncate" title={q.items.map(i => `${i.title} (x${i.quantity})`).join(', ')}>
                        {q.items.map(i => `${i.title} (x${i.quantity})`).join(', ')}
                      </td>
                      <td className="p-4 font-bold text-foreground">₹{q.totalAmount}</td>
                      <td className="p-4 text-xs text-muted-foreground">{new Date(q.validUntil).toLocaleDateString()}</td>
                      <td className="p-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          q.status === 'Accepted' ? 'bg-emerald-500/10 text-emerald-600' :
                          q.status === 'Sent' ? 'bg-blue-500/10 text-blue-600' :
                          q.status === 'Draft' ? 'bg-muted text-muted-foreground' : 'bg-rose-500/10 text-rose-600'
                        }`}>
                          {q.status}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-muted-foreground">{new Date(q.createdAt).toLocaleDateString()}</td>
                      <td className="p-4 text-right space-x-2">
                        {isAdmin && q.status !== 'Accepted' && (
                          <button
                            onClick={() => handleConvertQuote(q._id)}
                            className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 rounded-lg transition-colors inline-flex items-center gap-1 text-[11px] font-bold"
                          >
                            <CheckCircle size={12} /> Convert to Invoice
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedQuote(q)}
                          className="p-1.5 bg-muted/65 hover:bg-primary/10 text-muted-foreground hover:text-primary rounded-lg transition-colors inline-flex items-center gap-1 text-[11px] font-bold"
                        >
                          <Eye size={14} /> View Quote
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================= NEW INVOICE MODAL ================= */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-4xl h-[90vh] flex flex-col justify-between overflow-hidden shadow-2xl animate-scaleUp">
            
            {/* Header */}
            <div className="p-6 border-b border-border flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-lg font-bold font-display text-foreground">Create New Sales Invoice</h2>
                <p className="text-xs text-muted-foreground">Select a client and add catalogue books or manual items to sell.</p>
              </div>
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="p-1.5 bg-muted/60 border border-border rounded-lg text-muted-foreground hover:text-foreground transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Client Selection Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1.5">Client Type</label>
                  <select
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={clientType}
                    onChange={(e) => {
                      setClientType(e.target.value);
                      setSelectedMember(null);
                      setMemberSearch('');
                    }}
                  >
                    <option value="Member">Library Member</option>
                    <option value="Walk-in">Walk-in Customer</option>
                  </select>
                </div>

                {clientType === 'Member' ? (
                  <div className="relative md:col-span-2">
                    <label className="text-xs font-bold text-muted-foreground block mb-1.5">Search Member</label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Type member name, email or ID..."
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={memberSearch}
                        onChange={(e) => {
                          setMemberSearch(e.target.value);
                          setShowMemberSuggestions(true);
                          if (!e.target.value) setSelectedMember(null);
                        }}
                        onFocus={() => setShowMemberSuggestions(true)}
                      />
                      
                      {showMemberSuggestions && memberSuggestions.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-border">
                          {memberSuggestions.map((m) => (
                            <button
                              key={m._id}
                              type="button"
                              onClick={() => {
                                setSelectedMember(m);
                                setMemberSearch(`${m.name} (${m.membershipId})`);
                                setShowMemberSuggestions(false);
                              }}
                              className="w-full text-left px-4 py-2.5 hover:bg-muted/40 transition-colors flex flex-col"
                            >
                              <span className="text-sm font-semibold text-foreground">{m.name}</span>
                              <span className="text-[10px] text-muted-foreground font-mono">{m.membershipId} • {m.email}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:col-span-2">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1.5">Client Name *</label>
                      <input
                        type="text"
                        placeholder="John Doe"
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={walkInClient.name}
                        onChange={(e) => setWalkInClient({ ...walkInClient, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1.5">Client Email</label>
                      <input
                        type="email"
                        placeholder="john@example.com"
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={walkInClient.email}
                        onChange={(e) => setWalkInClient({ ...walkInClient, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1.5">Client Phone</label>
                      <input
                        type="text"
                        placeholder="9876543210"
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={walkInClient.phone}
                        onChange={(e) => setWalkInClient({ ...walkInClient, phone: e.target.value })}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Add Item Row */}
              <div className="border border-border p-4 rounded-2xl bg-muted/5 space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Add Item to Sale</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  
                  {/* Search Book */}
                  <div className="relative md:col-span-2">
                    <label className="text-xs font-bold text-muted-foreground block mb-1">Item Title / Select Book</label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search catalog or type manual title..."
                        className="w-full bg-card border border-border rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                        value={bookSearch}
                        onChange={(e) => {
                          setBookSearch(e.target.value);
                          setShowBookSuggestions(true);
                          if (!e.target.value) setSelectedBook(null);
                        }}
                        onFocus={() => setShowBookSuggestions(true)}
                      />
                      
                      {showBookSuggestions && bookSuggestions.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-border">
                          {bookSuggestions.map((b) => (
                            <button
                              key={b._id}
                              type="button"
                              onClick={() => {
                                setSelectedBook(b);
                                setBookSearch(b.title);
                                setShowBookSuggestions(false);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-muted/40 transition-colors flex flex-col text-xs"
                            >
                              <span className="font-semibold text-foreground">{b.title}</span>
                              <span className="text-[10px] text-muted-foreground">Code: {b.bookCode} • Available: {b.quantity}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Price */}
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">Unit Price (₹)</label>
                    <input
                      type="number"
                      placeholder="199"
                      className="w-full bg-card border border-border rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                    />
                  </div>

                  {/* Quantity */}
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-xs font-bold text-muted-foreground block mb-1">Qty</label>
                      <input
                        type="number"
                        min="1"
                        className="w-full bg-card border border-border rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                        value={itemQty}
                        onChange={(e) => setItemQty(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddRowItem}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold p-2.5 rounded-xl text-xs hover-scale h-9 shrink-0 flex items-center justify-center"
                    >
                      <Plus size={16} /> Add
                    </button>
                  </div>

                </div>
              </div>

              {/* Items Grid List */}
              <div className="border border-border rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/30 border-b border-border font-bold text-muted-foreground">
                    <tr>
                      <th className="p-3">Item Title</th>
                      <th className="p-3">Unit Price</th>
                      <th className="p-3">Quantity</th>
                      <th className="p-3">Total</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-muted-foreground">No items added to invoice yet.</td>
                      </tr>
                    ) : (
                      items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-3 font-semibold">{item.title}</td>
                          <td className="p-3">₹{item.price}</td>
                          <td className="p-3 font-semibold">{item.quantity}</td>
                          <td className="p-3 font-bold">₹{item.total}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveRowItem(idx)}
                              className="p-1 hover:bg-rose-500/10 text-rose-500 rounded transition-colors"
                            >
                              <Trash size={14} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Calculations Block */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1">Payment Method</label>
                      <select
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                        <option value="UPI">UPI / QR Scan</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1">Payment Status</label>
                      <select
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value)}
                      >
                        <option value="Paid">Paid (Completed)</option>
                        <option value="Unpaid">Unpaid (Outstanding)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1.5">Remarks / Terms</label>
                    <textarea
                      placeholder="Add remarks or terms of sale..."
                      className="w-full bg-muted/20 border border-border rounded-xl p-3 text-xs focus:outline-none focus:border-primary text-foreground h-20 resize-none"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </div>
                </div>

                {/* Pricing Totals */}
                <div className="bg-muted/5 border border-border p-5 rounded-2xl flex flex-col justify-between">
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal:</span>
                      <span className="font-semibold text-foreground">₹{getSubtotal()}</span>
                    </div>

                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Discount (₹):</span>
                      <input
                        type="number"
                        className="w-20 bg-card border border-border rounded px-2 py-0.5 text-right font-semibold text-foreground focus:outline-none focus:border-primary text-xs"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                      />
                    </div>

                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Tax / GST (₹):</span>
                      <input
                        type="number"
                        className="w-20 bg-card border border-border rounded px-2 py-0.5 text-right font-semibold text-foreground focus:outline-none focus:border-primary text-xs"
                        value={tax}
                        onChange={(e) => setTax(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="border-t border-border pt-4 mt-4 flex justify-between items-center">
                    <span className="font-bold text-foreground">Total Amount:</span>
                    <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">₹{getTotalAmount()}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Footer buttons */}
            <div className="p-6 border-t border-border flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowInvoiceModal(false)}
                className="px-4 py-2 border border-border rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveInvoice}
                className="px-5 py-2.5 bg-primary text-primary-foreground font-bold rounded-xl text-xs hover-scale shadow-sm shadow-primary/20"
              >
                Generate Tax Invoice
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ================= NEW QUOTE MODAL ================= */}
      {showQuoteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-4xl h-[90vh] flex flex-col justify-between overflow-hidden shadow-2xl animate-scaleUp">
            
            {/* Header */}
            <div className="p-6 border-b border-border flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-lg font-bold font-display text-foreground">Create Sales Quotation</h2>
                <p className="text-xs text-muted-foreground">Generate pricing quote proposal for custom items or library duplicates.</p>
              </div>
              <button
                onClick={() => setShowQuoteModal(false)}
                className="p-1.5 bg-muted/60 border border-border rounded-lg text-muted-foreground hover:text-foreground transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Client Selection Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1.5">Client Type</label>
                  <select
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={clientType}
                    onChange={(e) => {
                      setClientType(e.target.value);
                      setSelectedMember(null);
                      setMemberSearch('');
                    }}
                  >
                    <option value="Member">Library Member</option>
                    <option value="Walk-in">Walk-in Customer</option>
                  </select>
                </div>

                {clientType === 'Member' ? (
                  <div className="relative md:col-span-2">
                    <label className="text-xs font-bold text-muted-foreground block mb-1.5">Search Member</label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Type member name, email or ID..."
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={memberSearch}
                        onChange={(e) => {
                          setMemberSearch(e.target.value);
                          setShowMemberSuggestions(true);
                          if (!e.target.value) setSelectedMember(null);
                        }}
                        onFocus={() => setShowMemberSuggestions(true)}
                      />
                      
                      {showMemberSuggestions && memberSuggestions.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-border">
                          {memberSuggestions.map((m) => (
                            <button
                              key={m._id}
                              type="button"
                              onClick={() => {
                                setSelectedMember(m);
                                setMemberSearch(`${m.name} (${m.membershipId})`);
                                setShowMemberSuggestions(false);
                              }}
                              className="w-full text-left px-4 py-2.5 hover:bg-muted/40 transition-colors flex flex-col"
                            >
                              <span className="text-sm font-semibold text-foreground">{m.name}</span>
                              <span className="text-[10px] text-muted-foreground font-mono">{m.membershipId} • {m.email}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:col-span-2">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1.5">Client Name *</label>
                      <input
                        type="text"
                        placeholder="School/College Name"
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={walkInClient.name}
                        onChange={(e) => setWalkInClient({ ...walkInClient, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1.5">Client Email</label>
                      <input
                        type="email"
                        placeholder="procure@college.edu"
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={walkInClient.email}
                        onChange={(e) => setWalkInClient({ ...walkInClient, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1.5">Client Phone</label>
                      <input
                        type="text"
                        placeholder="022-26490334"
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={walkInClient.phone}
                        onChange={(e) => setWalkInClient({ ...walkInClient, phone: e.target.value })}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Add Item Row */}
              <div className="border border-border p-4 rounded-2xl bg-muted/5 space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Add Quote Item</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  
                  {/* Search Book */}
                  <div className="relative md:col-span-2">
                    <label className="text-xs font-bold text-muted-foreground block mb-1">Select Book / Item Description</label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search catalogue or type manual description..."
                        className="w-full bg-card border border-border rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                        value={bookSearch}
                        onChange={(e) => {
                          setBookSearch(e.target.value);
                          setShowBookSuggestions(true);
                          if (!e.target.value) setSelectedBook(null);
                        }}
                        onFocus={() => setShowBookSuggestions(true)}
                      />
                      
                      {showBookSuggestions && bookSuggestions.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-border">
                          {bookSuggestions.map((b) => (
                            <button
                              key={b._id}
                              type="button"
                              onClick={() => {
                                setSelectedBook(b);
                                setBookSearch(b.title);
                                setShowBookSuggestions(false);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-muted/40 transition-colors flex flex-col text-xs"
                            >
                              <span className="font-semibold text-foreground">{b.title}</span>
                              <span className="text-[10px] text-muted-foreground">Code: {b.bookCode} • Available: {b.quantity}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Price */}
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">Proposed Price (₹)</label>
                    <input
                      type="number"
                      placeholder="199"
                      className="w-full bg-card border border-border rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                    />
                  </div>

                  {/* Quantity */}
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-xs font-bold text-muted-foreground block mb-1">Qty</label>
                      <input
                        type="number"
                        min="1"
                        className="w-full bg-card border border-border rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                        value={itemQty}
                        onChange={(e) => setItemQty(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddRowItem}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold p-2.5 rounded-xl text-xs hover-scale h-9 shrink-0 flex items-center justify-center"
                    >
                      <Plus size={16} /> Add
                    </button>
                  </div>

                </div>
              </div>

              {/* Items Grid List */}
              <div className="border border-border rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/30 border-b border-border font-bold text-muted-foreground">
                    <tr>
                      <th className="p-3">Item Proposal</th>
                      <th className="p-3">Proposed Unit Price</th>
                      <th className="p-3">Quantity</th>
                      <th className="p-3">Total</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-muted-foreground">No quote items proposed yet.</td>
                      </tr>
                    ) : (
                      items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-3 font-semibold">{item.title}</td>
                          <td className="p-3">₹{item.price}</td>
                          <td className="p-3 font-semibold">{item.quantity}</td>
                          <td className="p-3 font-bold">₹{item.total}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveRowItem(idx)}
                              className="p-1 hover:bg-rose-500/10 text-rose-500 rounded transition-colors"
                            >
                              <Trash size={14} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Calculations Block */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">Quote Valid Until</label>
                    <input
                      type="date"
                      className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                      value={validUntil}
                      onChange={(e) => setValidUntil(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1.5">Remarks / Quotation Terms</label>
                    <textarea
                      placeholder="Add terms and conditions or delivery remarks..."
                      className="w-full bg-muted/20 border border-border rounded-xl p-3 text-xs focus:outline-none focus:border-primary text-foreground h-20 resize-none"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </div>
                </div>

                {/* Pricing Totals */}
                <div className="bg-muted/5 border border-border p-5 rounded-2xl flex flex-col justify-between">
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal:</span>
                      <span className="font-semibold text-foreground">₹{getSubtotal()}</span>
                    </div>

                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Discount (₹):</span>
                      <input
                        type="number"
                        className="w-20 bg-card border border-border rounded px-2 py-0.5 text-right font-semibold text-foreground focus:outline-none focus:border-primary text-xs"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="border-t border-border pt-4 mt-4 flex justify-between items-center">
                    <span className="font-bold text-foreground">Total Proposed Amount:</span>
                    <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">₹{getTotalAmount()}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Footer buttons */}
            <div className="p-6 border-t border-border flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowQuoteModal(false)}
                className="px-4 py-2 border border-border rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveQuote}
                className="px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-xs hover-scale shadow-sm shadow-indigo-500/20"
              >
                Generate Quote Proposal
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ================= INVOICE DETAIL VIEW MODAL (PRINT FRIENDLY) ================= */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col justify-between overflow-hidden shadow-2xl animate-scaleUp">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-border flex justify-between items-center shrink-0 print:hidden">
              <h2 className="text-lg font-bold font-display text-foreground">Tax Invoice View</h2>
              <div className="flex gap-2">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-bold hover:opacity-90"
                >
                  <Printer size={14} /> Print Invoice
                </button>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="p-1.5 bg-muted border border-border rounded-lg text-muted-foreground hover:text-foreground transition-all"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Print Area */}
            <div className="flex-1 overflow-y-auto p-8 space-y-6 font-sans text-foreground" id="printable-area">
              
              {/* Header Details */}
              <div className="flex justify-between items-start border-b border-border pb-6">
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight text-primary">LABRARY ENTERPRISE</h1>
                  <p className="text-xs text-muted-foreground mt-1">Modern Library Management System & Book Catalogue</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Maharashtra, India</p>
                </div>
                <div className="text-right">
                  <h2 className="text-lg font-extrabold text-foreground">TAX INVOICE</h2>
                  <p className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-1">{selectedInvoice.invoiceNumber}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Date: {new Date(selectedInvoice.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Bill To Block */}
              <div className="grid grid-cols-2 gap-6 text-xs">
                <div>
                  <span className="font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">Billed To:</span>
                  {selectedInvoice.clientType === 'Member' ? (
                    <div>
                      <h4 className="font-bold text-sm">{selectedInvoice.member?.name}</h4>
                      <p className="text-muted-foreground mt-0.5">Member ID: {selectedInvoice.member?.membershipId}</p>
                      <p className="text-muted-foreground">Email: {selectedInvoice.member?.email}</p>
                      {selectedInvoice.member?.phone && <p className="text-muted-foreground">Phone: {selectedInvoice.member?.phone}</p>}
                      {selectedInvoice.member?.address && <p className="text-muted-foreground">Address: {selectedInvoice.member?.address}</p>}
                    </div>
                  ) : (
                    <div>
                      <h4 className="font-bold text-sm">{selectedInvoice.walkInClient?.name}</h4>
                      <p className="text-muted-foreground mt-0.5">Walk-in Client</p>
                      {selectedInvoice.walkInClient?.email && <p className="text-muted-foreground">Email: {selectedInvoice.walkInClient?.email}</p>}
                      {selectedInvoice.walkInClient?.phone && <p className="text-muted-foreground">Phone: {selectedInvoice.walkInClient?.phone}</p>}
                      {selectedInvoice.walkInClient?.address && <p className="text-muted-foreground">Address: {selectedInvoice.walkInClient?.address}</p>}
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <span className="font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">Invoice Info:</span>
                  <p className="text-muted-foreground">Payment Method: <span className="font-semibold text-foreground">{selectedInvoice.paymentMethod}</span></p>
                  <p className="text-muted-foreground mt-0.5">Payment Status: <span className="font-bold text-emerald-500">{selectedInvoice.paymentStatus}</span></p>
                  <p className="text-muted-foreground mt-0.5">Invoice Status: <span className="font-semibold text-foreground">{selectedInvoice.status}</span></p>
                </div>
              </div>

              {/* Invoice Items Table */}
              <div className="border border-border rounded-xl overflow-hidden mt-6">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/30 border-b border-border font-bold text-muted-foreground">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">Item Description</th>
                      <th className="p-3">Unit Price</th>
                      <th className="p-3">Quantity</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground">
                    {selectedInvoice.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-3 text-muted-foreground">{idx + 1}</td>
                        <td className="p-3 font-semibold">{item.title}</td>
                        <td className="p-3">₹{item.price}</td>
                        <td className="p-3">{item.quantity}</td>
                        <td className="p-3 text-right font-bold">₹{item.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Calculation Totals */}
              <div className="flex justify-end mt-6 text-xs">
                <div className="w-64 space-y-2 border-t border-border pt-4">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal:</span>
                    <span className="font-semibold text-foreground">₹{selectedInvoice.subtotal}</span>
                  </div>
                  {selectedInvoice.discount > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Discount:</span>
                      <span className="font-semibold text-rose-500">-₹{selectedInvoice.discount}</span>
                    </div>
                  )}
                  {selectedInvoice.tax > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Tax / GST:</span>
                      <span className="font-semibold text-foreground">+₹{selectedInvoice.tax}</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-2 flex justify-between font-bold text-sm">
                    <span>Total Amount Billed:</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-extrabold text-base">₹{selectedInvoice.totalAmount}</span>
                  </div>
                </div>
              </div>

              {/* Signature Line */}
              <div className="flex justify-between items-end pt-12 text-xs">
                <div>
                  <p className="text-muted-foreground">Thank you for your business!</p>
                  {selectedInvoice.remarks && (
                    <p className="text-[10px] text-muted-foreground mt-2 max-w-sm italic">
                      Remarks: {selectedInvoice.remarks}
                    </p>
                  )}
                </div>
                <div className="text-center w-48 border-t border-border/80 pt-1.5">
                  <p className="font-bold text-foreground">Authorized Signature</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Labrary ERP Systems</p>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ================= QUOTE DETAIL VIEW MODAL (PRINT FRIENDLY) ================= */}
      {selectedQuote && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col justify-between overflow-hidden shadow-2xl animate-scaleUp">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-border flex justify-between items-center shrink-0 print:hidden">
              <h2 className="text-lg font-bold font-display text-foreground">Quotation Proposal View</h2>
              <div className="flex gap-2">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-bold hover:opacity-90"
                >
                  <Printer size={14} /> Print Proposal
                </button>
                <button
                  onClick={() => setSelectedQuote(null)}
                  className="p-1.5 bg-muted border border-border rounded-lg text-muted-foreground hover:text-foreground transition-all"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Print Area */}
            <div className="flex-1 overflow-y-auto p-8 space-y-6 font-sans text-foreground" id="printable-area">
              
              {/* Header Details */}
              <div className="flex justify-between items-start border-b border-border pb-6">
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight text-primary">LABRARY ENTERPRISE</h1>
                  <p className="text-xs text-muted-foreground mt-1">Modern Library Management System & Book Catalogue</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Maharashtra, India</p>
                </div>
                <div className="text-right">
                  <h2 className="text-lg font-extrabold text-foreground">SALES QUOTATION</h2>
                  <p className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-1">{selectedQuote.quoteNumber}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Date: {new Date(selectedQuote.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Bill To Block */}
              <div className="grid grid-cols-2 gap-6 text-xs">
                <div>
                  <span className="font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">Proposed Client:</span>
                  {selectedQuote.clientType === 'Member' ? (
                    <div>
                      <h4 className="font-bold text-sm">{selectedQuote.member?.name}</h4>
                      <p className="text-muted-foreground mt-0.5">Member ID: {selectedQuote.member?.membershipId}</p>
                      <p className="text-muted-foreground">Email: {selectedQuote.member?.email}</p>
                      {selectedQuote.member?.phone && <p className="text-muted-foreground">Phone: {selectedQuote.member?.phone}</p>}
                      {selectedQuote.member?.address && <p className="text-muted-foreground">Address: {selectedQuote.member?.address}</p>}
                    </div>
                  ) : (
                    <div>
                      <h4 className="font-bold text-sm">{selectedQuote.walkInClient?.name}</h4>
                      <p className="text-muted-foreground mt-0.5">Walk-in Client</p>
                      {selectedQuote.walkInClient?.email && <p className="text-muted-foreground">Email: {selectedQuote.walkInClient?.email}</p>}
                      {selectedQuote.walkInClient?.phone && <p className="text-muted-foreground">Phone: {selectedQuote.walkInClient?.phone}</p>}
                      {selectedQuote.walkInClient?.address && <p className="text-muted-foreground">Address: {selectedQuote.walkInClient?.address}</p>}
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <span className="font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">Proposal Validity:</span>
                  <p className="text-muted-foreground">Valid Until: <span className="font-semibold text-foreground">{new Date(selectedQuote.validUntil).toLocaleDateString()}</span></p>
                  <p className="text-muted-foreground mt-0.5">Quote Status: <span className="font-bold text-indigo-500">{selectedQuote.status}</span></p>
                </div>
              </div>

              {/* Quote Items Table */}
              <div className="border border-border rounded-xl overflow-hidden mt-6">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/30 border-b border-border font-bold text-muted-foreground">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">Proposed Item</th>
                      <th className="p-3">Proposed Price</th>
                      <th className="p-3">Quantity</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground">
                    {selectedQuote.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-3 text-muted-foreground">{idx + 1}</td>
                        <td className="p-3 font-semibold">{item.title}</td>
                        <td className="p-3">₹{item.proposedPrice}</td>
                        <td className="p-3">{item.quantity}</td>
                        <td className="p-3 text-right font-bold">₹{item.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Calculation Totals */}
              <div className="flex justify-end mt-6 text-xs">
                <div className="w-64 space-y-2 border-t border-border pt-4">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal:</span>
                    <span className="font-semibold text-foreground">₹{selectedQuote.subtotal}</span>
                  </div>
                  {selectedQuote.discount > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Proposed Discount:</span>
                      <span className="font-semibold text-rose-500">-₹{selectedQuote.discount}</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-2 flex justify-between font-bold text-sm">
                    <span>Total Proposal Amount:</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-extrabold text-base">₹{selectedQuote.totalAmount}</span>
                  </div>
                </div>
              </div>

              {/* Signature Line */}
              <div className="flex justify-between items-end pt-12 text-xs">
                <div>
                  <p className="text-muted-foreground">Quote is subject to terms and book stock availability.</p>
                  {selectedQuote.remarks && (
                    <p className="text-[10px] text-muted-foreground mt-2 max-w-sm italic">
                      Quotation Terms: {selectedQuote.remarks}
                    </p>
                  )}
                </div>
                <div className="text-center w-48 border-t border-border/80 pt-1.5">
                  <p className="font-bold text-foreground">Authorized Signature</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Labrary ERP Systems</p>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Sales;
