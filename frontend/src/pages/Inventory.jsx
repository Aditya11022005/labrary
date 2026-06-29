import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Search, 
  AlertCircle, 
  RefreshCw, 
  Edit2, 
  Boxes, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  QrCode, 
  Printer, 
  Scan,
  BookOpen,
  MapPin,
  X
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Inventory = () => {
  const { t } = useTranslation();
  const [copies, setCopies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Modal states for adjusting status
  const [selectedCopy, setSelectedCopy] = useState(null);
  const [statusForm, setStatusForm] = useState({
    status: 'Available',
    remarks: '',
  });

  // Label Print Modal state
  const [selectedLabelCopy, setSelectedLabelCopy] = useState(null);

  // Scanner scanner look-up
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports/export/inventory');
      if (data.success) {
        setCopies(data.data);
      }
    } catch (err) {
      toast.error('Failed to load inventory log');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleEditStatusClick = (copy) => {
    setSelectedCopy(copy);
    setStatusForm({
      status: copy.status,
      remarks: '',
    });
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/books/inventory/${selectedCopy._id}/status`, statusForm);
      if (data.success) {
        toast.success('Inventory status updated successfully');
        fetchInventory();
        setSelectedCopy(null);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  // Mock Camera scan for looking up copies
  const startScanner = async () => {
    try {
      setScannerOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraStream(stream);
      
      // Auto resolve lookup after 2 seconds mock scan
      setTimeout(() => {
        if (copies.length > 0) {
          const randomIndex = Math.floor(Math.random() * copies.length);
          const mockCopy = copies[randomIndex];
          setSearch(mockCopy.accessionNumber);
          toast.success(`Scanned: ${mockCopy.accessionNumber}`);
        }
        stopScanner();
      }, 2000);
    } catch (err) {
      toast.error('Camera access denied or unavailable');
      setScannerOpen(false);
    }
  };

  const stopScanner = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setScannerOpen(false);
  };

  // KPI Calculations
  const totalCopies = copies.length;
  const availableCount = copies.filter(c => c.status === 'Available').length;
  const issuedCount = copies.filter(c => c.status === 'Issued').length;
  const repairCount = copies.filter(c => c.status === 'Repair').length;
  const damagedLostCount = copies.filter(c => c.status === 'Damaged' || c.status === 'Lost' || c.status === 'Discarded').length;

  // Filter copies dynamically
  const filteredCopies = copies.filter((c) => {
    // 1. Status Filter Tab
    if (statusFilter !== 'All') {
      if (statusFilter === 'DamagedLost') {
        if (c.status !== 'Damaged' && c.status !== 'Lost' && c.status !== 'Discarded') return false;
      } else if (c.status !== statusFilter) {
        return false;
      }
    }

    // 2. Search Text
    if (search.trim()) {
      const searchRegex = new RegExp(search, 'i');
      return (
        (c.accessionNumber && searchRegex.test(c.accessionNumber)) ||
        (c.book && searchRegex.test(c.book.title)) ||
        (c.book && searchRegex.test(c.book.bookCode)) ||
        (c.status && searchRegex.test(c.status))
      );
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">{t('inventory')}</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage individual physical copies, condition logs, and placement tracking.</p>
        </div>
        <button
          onClick={fetchInventory}
          className="p-2 border border-border rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors bg-card"
          title="Refresh Table"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total copies */}
        <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-primary/50 transition-all duration-300">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-muted-foreground">Total Inventory</span>
            <Boxes className="text-primary" size={18} />
          </div>
          <h3 className="text-2xl font-extrabold font-display mt-2">{loading ? '...' : totalCopies}</h3>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-primary group-hover:scale-110 transition-transform duration-300">
            <Boxes size={80} />
          </div>
        </div>

        {/* Available */}
        <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-emerald-500/50 transition-all duration-300">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-muted-foreground">Available</span>
            <CheckCircle className="text-emerald-500" size={18} />
          </div>
          <h3 className="text-2xl font-extrabold font-display mt-2 text-emerald-600 dark:text-emerald-400">{loading ? '...' : availableCount}</h3>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-emerald-500 group-hover:scale-110 transition-transform duration-300">
            <CheckCircle size={80} />
          </div>
        </div>

        {/* Issued */}
        <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-blue-500/50 transition-all duration-300">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-muted-foreground">Issued</span>
            <Clock className="text-blue-500" size={18} />
          </div>
          <h3 className="text-2xl font-extrabold font-display mt-2 text-blue-600 dark:text-blue-400">{loading ? '...' : issuedCount}</h3>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-blue-500 group-hover:scale-110 transition-transform duration-300">
            <Clock size={80} />
          </div>
        </div>

        {/* Under Repair */}
        <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-amber-500/50 transition-all duration-300">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-muted-foreground">In Repair</span>
            <AlertCircle className="text-amber-500" size={18} />
          </div>
          <h3 className="text-2xl font-extrabold font-display mt-2 text-amber-600 dark:text-amber-400">{loading ? '...' : repairCount}</h3>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-amber-500 group-hover:scale-110 transition-transform duration-300">
            <AlertCircle size={80} />
          </div>
        </div>

        {/* Damaged / Lost */}
        <div className="bg-card border border-border p-4 rounded-2xl col-span-2 lg:col-span-1 flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-rose-500/50 transition-all duration-300">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-muted-foreground">Damaged & Lost</span>
            <AlertTriangle className="text-rose-500" size={18} />
          </div>
          <h3 className="text-2xl font-extrabold font-display mt-2 text-rose-600 dark:text-rose-400">{loading ? '...' : damagedLostCount}</h3>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-rose-500 group-hover:scale-110 transition-transform duration-300">
            <AlertTriangle size={80} />
          </div>
        </div>
      </div>

      {/* Filter Options Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder="Search by Accession #, Book Title, Code..."
            className="w-full bg-card border border-border rounded-xl py-2.5 pl-11 pr-24 text-sm focus:outline-none focus:border-primary transition-colors"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            onClick={startScanner}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 px-3 py-1 bg-muted border border-border text-muted-foreground hover:text-foreground rounded-lg text-xs font-medium transition-colors"
            title="Scan physical book label"
          >
            <Scan size={14} /> Scan
          </button>
        </div>

        {/* Dynamic Filters Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-muted/40 p-1 rounded-xl border border-border self-start">
          {[
            { label: 'All Copies', val: 'All' },
            { label: 'Available', val: 'Available' },
            { label: 'Issued', val: 'Issued' },
            { label: 'Repair', val: 'Repair' },
            { label: 'Damaged / Lost', val: 'DamagedLost' }
          ].map((tab) => (
            <button
              key={tab.val}
              onClick={() => setStatusFilter(tab.val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === tab.val
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mock Camera Scanner Modal Overlay */}
      {scannerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex flex-col items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-sm text-center relative overflow-hidden shadow-2xl">
            <h3 className="text-base font-bold mb-1">Scanning Book Label</h3>
            <p className="text-xs text-muted-foreground mb-4">Position barcode inside scanner viewfinder.</p>
            
            {/* Viewfinder simulation */}
            <div className="w-full aspect-square max-w-[200px] mx-auto border-2 border-primary rounded-2xl relative flex items-center justify-center overflow-hidden mb-6 bg-slate-950">
              <div className="absolute inset-x-0 h-0.5 bg-primary animate-bounce shadow-md shadow-primary" />
              <Scan size={60} className="text-muted-foreground/30 animate-pulse" />
            </div>

            <button
              onClick={stopScanner}
              className="w-full py-2.5 bg-muted hover:bg-muted-foreground/10 text-foreground font-semibold rounded-xl text-xs transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Inventory Table */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-muted rounded-xl"></div>
          <div className="h-40 bg-muted rounded-2xl"></div>
        </div>
      ) : filteredCopies.length === 0 ? (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <AlertCircle size={40} className="mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No physical copy matches found.</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap md:whitespace-normal">
              <thead className="bg-muted/10 border-b border-border">
                <tr className="text-xs text-muted-foreground uppercase font-bold">
                  <th className="p-4">Accession Number</th>
                  <th className="p-4">Book Catalog Title</th>
                  <th className="p-4">Book Code</th>
                  <th className="p-4">Shelf Location</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Condition Remarks</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCopies.map((copy) => (
                  <tr key={copy._id} className="hover:bg-muted/10 transition-colors">
                    {/* Accession ID */}
                    <td className="p-4 font-mono font-bold text-primary text-sm">{copy.accessionNumber}</td>
                    
                    {/* Title with small Thumbnail */}
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-10 rounded bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                          {copy.book?.images && copy.book.images.length > 0 ? (
                            <img src={copy.book.images[0]} alt={copy.book.title} className="w-full h-full object-cover" />
                          ) : (
                            <BookOpen size={14} />
                          )}
                        </div>
                        <div className="min-w-0 max-w-[200px] md:max-w-xs">
                          <h4 className="font-semibold text-foreground truncate">{copy.book?.title}</h4>
                          <p className="text-[10px] text-muted-foreground truncate">{copy.book?.authors?.join(', ')}</p>
                        </div>
                      </div>
                    </td>

                    {/* Book Code */}
                    <td className="p-4 font-mono text-xs text-muted-foreground">{copy.book?.bookCode}</td>
                    
                    {/* Shelf Location */}
                    <td className="p-4 text-xs">
                      {copy.book?.location ? (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <MapPin size={12} className="text-primary" />
                          <span>
                            F:{copy.book.location.floor} S:{copy.book.location.section} R:{copy.book.location.rack}
                          </span>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="p-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        copy.status === 'Available' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                        copy.status === 'Issued' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                        copy.status === 'Reserved' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' :
                        copy.status === 'Repair' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                        'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}>
                        {copy.status}
                      </span>
                    </td>

                    {/* Remarks */}
                    <td className="p-4 text-xs text-muted-foreground max-w-[150px] truncate">{copy.remarks || '-'}</td>
                    
                    {/* Actions */}
                    <td className="p-4 text-right">
                      <div className="inline-flex gap-2">
                        {/* Print Label Icon Button */}
                        <button
                          onClick={() => setSelectedLabelCopy(copy)}
                          className="p-2 bg-muted hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
                          title="View / Print Label"
                        >
                          <QrCode size={14} />
                        </button>
                        
                        {/* Status Update */}
                        <button
                          onClick={() => handleEditStatusClick(copy)}
                          className="p-2 bg-muted hover:bg-muted-foreground/10 text-foreground rounded-lg transition-colors inline-flex items-center gap-1 text-xs font-semibold"
                          title="Update Copy Status"
                        >
                          <Edit2 size={13} /> Update
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Copy Status Modal */}
      {selectedCopy && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-md p-6 shadow-2xl relative">
            <h2 className="text-lg font-bold font-display mb-2">Adjust Copy Condition</h2>
            <p className="text-xs text-muted-foreground mb-4">
              Accession ID: <span className="font-mono font-bold text-primary">{selectedCopy.accessionNumber}</span>
            </p>

            <form onSubmit={handleStatusSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Select Status Condition</label>
                <select
                  className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm text-foreground"
                  value={statusForm.status}
                  onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
                >
                  <option value="Available">Available</option>
                  <option value="Lost">Lost</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Repair">Sent to Repair</option>
                  <option value="Discarded">Discarded (Out of Service)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Remarks / Adjust Log Reason</label>
                <textarea
                  placeholder="Reason for change in condition..."
                  className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm h-24 text-foreground"
                  value={statusForm.remarks}
                  onChange={(e) => setStatusForm({ ...statusForm, remarks: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border mt-6">
                <button
                  type="button"
                  onClick={() => setSelectedCopy(null)}
                  className="px-4 py-2 border border-border hover:bg-muted text-foreground font-semibold rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl text-xs hover-scale transition-colors"
                >
                  Save Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Label Print Modal */}
      {selectedLabelCopy && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-sm p-6 shadow-2xl relative text-center">
            <button
              onClick={() => setSelectedLabelCopy(null)}
              className="absolute right-4 top-4 p-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X size={16} />
            </button>
            
            <h3 className="text-base font-bold mb-1">Print Book Label</h3>
            <p className="text-xs text-muted-foreground mb-4">Attach this barcode label inside the book cover.</p>
            
            {/* Printable Label Area */}
            <div id="printable-label" className="bg-white p-6 border-2 border-dashed border-gray-300 rounded-2xl inline-block mx-auto">
              <p className="text-slate-950 font-bold text-xs uppercase tracking-wider mb-2 font-display">Labrary Systems</p>
              
              {/* Mock QR Code SVG */}
              <div className="bg-white p-2 rounded-xl inline-block">
                <svg width="140" height="140" viewBox="0 0 29 29" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0 0h9v9H0V0zm1 1v7h7V1H1zm11 0h9v9h-9V0zm1 1v7h7V1h-7zM0 12h9v9H0v-9zm1 1v7h7v-7H1zm11 0h4v4h-4v-4zm5 0h4v4h-4v-4zm-5 5h4v4h-4v-4zm9 0h3v3h-3v-3zm0-3h3v3h-3v-3zm-6 6h3v3h-3v-3zm3 0h3v3h-3v-3zm3 0h4v4h-4v-4z" fill="#09090b"/>
                  <path d="M2 2h5v5H2V2zm13 0h5v5h-5V2zM2 14h5v5H2v-5z" fill="#09090b"/>
                </svg>
              </div>
              
              <p className="text-slate-950 font-mono font-bold text-sm mt-3">{selectedLabelCopy.accessionNumber}</p>
              <p className="text-slate-600 text-[10px] max-w-[200px] truncate mt-0.5">{selectedLabelCopy.book?.title}</p>
            </div>

            {/* Print Action buttons */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setSelectedLabelCopy(null)}
                className="flex-1 px-4 py-2.5 border border-border hover:bg-muted text-foreground font-semibold rounded-xl text-xs transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="flex-1 px-4 py-2.5 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl text-xs hover-scale transition-colors flex items-center justify-center gap-1.5"
              >
                <Printer size={14} /> Print Label
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
