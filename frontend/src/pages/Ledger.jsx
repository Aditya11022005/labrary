import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  BookOpen, 
  Search, 
  FileSpreadsheet, 
  Loader2, 
  History, 
  ArrowRightLeft, 
  Clock, 
  Check, 
  X,
  AlertCircle
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Ledger = () => {
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.role === 'librarian' || user.role === 'staff';

  const [loading, setLoading] = useState(true);
  const [historyLog, setHistoryLog] = useState([]);
  const [historySearch, setHistorySearch] = useState('');

  const fetchLedgerData = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        // Fetch complete history logs for Admin
        const { data } = await api.get('/reports/export/circulation');
        if (data.success) {
          setHistoryLog(data.data || []);
        }
      } else {
        // Fetch personal logs for member
        const { data } = await api.get(`/members/${user.id}`);
        if (data.success) {
          const combinedMemberHistory = [
            ...(data.activeCirculations || []),
            ...(data.history || []).map(h => ({ 
              ...h, 
              member: { name: user.name, membershipId: user.membershipId } 
            }))
          ];
          setHistoryLog(combinedMemberHistory);
        }
      }
    } catch (err) {
      toast.error('Failed to load ledger records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedgerData();
  }, []);

  // CSV Export utility
  const handleExportCSV = () => {
    const headers = [
      'Receipt ID',
      'Member Name',
      'Membership ID',
      'Book Title',
      'Accession Number',
      'Type',
      'Date Issued/Reserved',
      'Due Date',
      'Return/Expiry Date',
      'Status',
      'Fine Amount (₹)'
    ];

    const rows = filteredHistoryLog.map(item => [
      item.receiptId || item._id,
      item.member?.name || 'N/A',
      item.member?.membershipId || 'N/A',
      item.book?.title || 'N/A',
      item.inventory?.accessionNumber || 'N/A',
      item.type,
      item.issueDate ? new Date(item.issueDate).toLocaleDateString() : new Date(item.createdAt).toLocaleDateString(),
      item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'N/A',
      item.returnDate ? new Date(item.returnDate).toLocaleDateString() : (item.reservationExpiryDate ? new Date(item.reservationExpiryDate).toLocaleDateString() : 'N/A'),
      item.status,
      item.fineAmount || 0
    ]);

    const csvContent = [
      headers.join(','), 
      ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Library_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Ledger exported successfully!');
  };

  // Local Search filter
  const filteredHistoryLog = historyLog.filter((item) => {
    if (!historySearch.trim()) return true;
    const searchRegex = new RegExp(historySearch, 'i');
    return (
      (item.receiptId && searchRegex.test(item.receiptId)) ||
      (item.member && (searchRegex.test(item.member.name) || searchRegex.test(item.member.membershipId))) ||
      (item.book && searchRegex.test(item.book.title)) ||
      (item.inventory && searchRegex.test(item.inventory.accessionNumber)) ||
      (item.status && searchRegex.test(item.status)) ||
      (item.type && searchRegex.test(item.type))
    );
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground flex items-center gap-2">
            <History className="text-primary" size={28} />
            {isAdmin ? 'Transaction Ledger' : 'My Activity Ledger'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAdmin
              ? 'Complete historical ledger of book issuances, returns, holds, and cancellations.'
              : 'Detailed chronological log of your library history, holdings, and activities.'}
          </p>
        </div>
        <button
          onClick={fetchLedgerData}
          className="p-2 border border-border rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors bg-card"
          title="Refresh Log"
        >
          <Loader2 className="animate-spin" size={16} />
        </button>
      </div>

      {/* Options bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative flex-1 max-w-md w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder="Search ledger by member, book title, accession #, status..."
            className="w-full bg-card border border-border rounded-xl py-2.5 pl-11 pr-4 text-sm focus:outline-none focus:border-primary text-foreground shadow-sm"
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
          />
        </div>
        
        {isAdmin && (
          <button
            onClick={handleExportCSV}
            className="w-full md:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold hover-scale transition-all flex items-center justify-center gap-2 shadow-sm shadow-indigo-500/10"
          >
            <FileSpreadsheet size={16} /> Export Ledger to Excel
          </button>
        )}
      </div>

      {/* History Table / List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-muted rounded-xl"></div>
          <div className="h-40 bg-muted rounded-2xl"></div>
        </div>
      ) : filteredHistoryLog.length === 0 ? (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <AlertCircle size={40} className="mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No ledger logs matched your query.</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap lg:whitespace-normal font-sans">
              <thead className="bg-muted/10 border-b border-border">
                <tr className="text-xs text-muted-foreground uppercase font-bold">
                  <th className="p-4">Receipt ID</th>
                  {isAdmin && <th className="p-4">Member Info</th>}
                  <th className="p-4">Book Title</th>
                  <th className="p-4">Accession #</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Date Issued</th>
                  <th className="p-4">Return/Expiry Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Fine</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredHistoryLog.map((item) => (
                  <tr key={item._id} className="hover:bg-muted/10 transition-colors">
                    {/* Receipt ID */}
                    <td className="p-4 font-mono text-[11px] font-bold text-muted-foreground">
                      {item.receiptId || item._id.substring(0, 10).toUpperCase()}
                    </td>
                    
                    {/* Member Info */}
                    {isAdmin && (
                      <td className="p-4">
                        <span className="font-semibold text-foreground block text-sm">{item.member?.name || 'N/A'}</span>
                        <span className="text-[10px] text-muted-foreground font-mono">{item.member?.membershipId || 'N/A'}</span>
                      </td>
                    )}
                    
                    {/* Book Title */}
                    <td className="p-4">
                      <div className="flex items-center gap-2 max-w-[200px] md:max-w-xs">
                        <div className="w-6 h-8 rounded bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px] shrink-0 overflow-hidden border border-border">
                          {item.book?.images?.length > 0 ? (
                            <img src={item.book.images[0]} alt="Book Cover" className="w-full h-full object-cover" />
                          ) : (
                            <BookOpen size={12} />
                          )}
                        </div>
                        <span className="font-semibold text-foreground truncate">{item.book?.title || 'N/A'}</span>
                      </div>
                    </td>

                    {/* Accession Code */}
                    <td className="p-4 font-mono text-xs font-bold text-primary">
                      {item.inventory?.accessionNumber || 'N/A'}
                    </td>

                    {/* Transaction Type */}
                    <td className="p-4">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.type === 'Issue' 
                          ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' 
                          : 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                      }`}>
                        {item.type}
                      </span>
                    </td>

                    {/* Issue Date */}
                    <td className="p-4 text-xs text-muted-foreground">
                      {item.issueDate ? new Date(item.issueDate).toLocaleDateString() : new Date(item.createdAt).toLocaleDateString()}
                    </td>

                    {/* Return Date */}
                    <td className="p-4 text-xs text-muted-foreground">
                      {item.returnDate 
                        ? new Date(item.returnDate).toLocaleDateString() 
                        : (item.reservationExpiryDate 
                          ? new Date(item.reservationExpiryDate).toLocaleDateString() 
                          : '-')}
                    </td>

                    {/* Status */}
                    <td className="p-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.status === 'Returned' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                        item.status === 'Issued' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                        item.status === 'Overdue' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' :
                        item.status === 'Cancelled' ? 'bg-slate-500/10 text-slate-600 dark:text-slate-400' :
                        'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      }`}>
                        {item.status}
                      </span>
                    </td>

                    {/* Fine Amount */}
                    <td className="p-4 text-right font-bold text-xs text-rose-500">
                      {item.fineAmount ? `₹${item.fineAmount}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Ledger;
