import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  ArrowRightLeft, 
  BookOpen, 
  Clock, 
  DollarSign, 
  Check, 
  Loader2, 
  AlertCircle, 
  Scan, 
  X,
  UserCheck,
  Calendar,
  AlertTriangle,
  Layers,
  Search,
  ChevronRight,
  Download,
  History,
  FileSpreadsheet
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Circulation = () => {
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.role === 'librarian' || user.role === 'staff';

  const [activeTab, setActiveTab] = useState(isAdmin ? 'desk' : 'loans');
  const [deskAction, setDeskAction] = useState('issue'); // 'issue' or 'return'
  const [loading, setLoading] = useState(true);

  // Administrative stats lists
  const [loans, setLoans] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [fines, setFines] = useState([]);
  const [historyLog, setHistoryLog] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [loansSearch, setLoansSearch] = useState('');

  // Member stats lists
  const [memberLoans, setMemberLoans] = useState([]);
  const [memberReservations, setMemberReservations] = useState([]);
  const [memberFines, setMemberFines] = useState([]);

  // Form states
  const [issueForm, setIssueForm] = useState({ membershipId: '', accessionNumber: '', customDueDate: '' });
  const [returnForm, setReturnForm] = useState({ accessionNumber: '', condition: 'Available', remarks: '' });
  const [submitting, setSubmitting] = useState(false);

  // Auto-suggest and search state
  const [memberSearch, setMemberSearch] = useState('');
  const [memberSuggestions, setMemberSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  // Book auto-suggest and search state for Issue Form
  const [bookSearch, setBookSearch] = useState('');
  const [bookSuggestions, setBookSuggestions] = useState([]);
  const [showBookSuggestions, setShowBookSuggestions] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [availableCopies, setAvailableCopies] = useState([]);

  // Book auto-suggest and search state for Return Form
  const [returnBookSearch, setReturnBookSearch] = useState('');
  const [returnBookSuggestions, setReturnBookSuggestions] = useState([]);
  const [showReturnBookSuggestions, setShowReturnBookSuggestions] = useState(false);
  const [selectedReturnBook, setSelectedReturnBook] = useState(null);
  const [issuedCopies, setIssuedCopies] = useState([]);

  // Scanner states
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanTarget, setScanTarget] = useState(''); // 'membershipId', 'accessionNumberIssue', 'accessionNumberReturn'
  const [cameraStream, setCameraStream] = useState(null);

  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.value = 1000;
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.35);
    } catch (err) {
      console.error('Audio beep failed', err);
    }
  };

  const startScanner = async (target) => {
    setScanTarget(target);
    setScannerOpen(true);
    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setCameraStream(stream);
        const videoElement = document.getElementById('scanner-video');
        if (videoElement) {
          videoElement.srcObject = stream;
        }
      } catch (err) {
        console.warn('Webcam not available or permitted, running simulation mode', err);
      }
    }, 100);
  };

  const stopScanner = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setScannerOpen(false);
  };

  useEffect(() => {
    if (!memberSearch || memberSearch.trim().length < 2) {
      setMemberSuggestions([]);
      return;
    }

    if (selectedMember && memberSearch === `${selectedMember.name} (${selectedMember.membershipId})`) {
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        const { data } = await api.get('/members', { params: { search: memberSearch, limit: 5 } });
        if (data.success) {
          setMemberSuggestions(data.data || []);
        }
      } catch (err) {
        console.error('Failed to query member autocomplete list', err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [memberSearch, selectedMember]);

  // Book Autocomplete Effect for Issue Form
  useEffect(() => {
    if (!bookSearch || bookSearch.trim().length < 2) {
      setBookSuggestions([]);
      return;
    }

    if (selectedBook && bookSearch === `${selectedBook.title} (${selectedBook.bookCode})`) {
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        const { data } = await api.get('/books', { params: { search: bookSearch, limit: 5 } });
        if (data.success) {
          setBookSuggestions(data.data || []);
        }
      } catch (err) {
        console.error('Failed to query book autocomplete list', err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [bookSearch, selectedBook]);

  // Book Autocomplete Effect for Return Form
  useEffect(() => {
    if (!returnBookSearch || returnBookSearch.trim().length < 2) {
      setReturnBookSuggestions([]);
      return;
    }

    if (selectedReturnBook && returnBookSearch === `${selectedReturnBook.title} (${selectedReturnBook.bookCode})`) {
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        const { data } = await api.get('/books', { params: { search: returnBookSearch, limit: 5 } });
        if (data.success) {
          setReturnBookSuggestions(data.data || []);
        }
      } catch (err) {
        console.error('Failed to query return book autocomplete list', err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [returnBookSearch, selectedReturnBook]);

  const fetchMemberDetailsById = async (idVal) => {
    try {
      const { data } = await api.get('/members', { params: { search: idVal } });
      if (data.success && data.data.length > 0) {
        const member = data.data[0];
        setSelectedMember(member);
        setMemberSearch(`${member.name} (${member.membershipId})`);
      }
    } catch (err) {
      console.error('Failed to fetch details for scanned member ID', err);
    }
  };

  const fetchBookDetailsByAccession = async (accNum, targetType) => {
    try {
      const match = accNum.match(/ACC-(.*)-\d+/);
      const bookCode = match ? match[1] : accNum;

      const { data } = await api.get('/books', { params: { search: bookCode } });
      if (data.success && data.data.length > 0) {
        const book = data.data[0];
        const bookDetailsRes = await api.get(`/books/${book._id}`);
        if (bookDetailsRes.data.success) {
          const copies = bookDetailsRes.data.copies || [];
          if (targetType === 'issue') {
            setSelectedBook(book);
            setBookSearch(`${book.title} (${book.bookCode})`);
            const avail = copies.filter(c => c.status === 'Available');
            setAvailableCopies(avail);
            setIssueForm(prev => ({ ...prev, accessionNumber: accNum }));
          } else {
            setSelectedReturnBook(book);
            setReturnBookSearch(`${book.title} (${book.bookCode})`);
            const issued = copies.filter(c => c.status === 'Issued' || c.status === 'Overdue');
            setIssuedCopies(issued);
            setReturnForm(prev => ({ ...prev, accessionNumber: accNum }));
          }
        }
      }
    } catch (err) {
      console.error('Failed to resolve book details by accession number', err);
    }
  };

  const handleMockScan = (value) => {
    playBeep();
    if (scanTarget === 'membershipId') {
      setIssueForm((prev) => ({ ...prev, membershipId: value }));
      fetchMemberDetailsById(value);
    } else if (scanTarget === 'accessionNumberIssue') {
      setIssueForm((prev) => ({ ...prev, accessionNumber: value }));
      fetchBookDetailsByAccession(value, 'issue');
    } else if (scanTarget === 'accessionNumberReturn') {
      setReturnForm((prev) => ({ ...prev, accessionNumber: value }));
      fetchBookDetailsByAccession(value, 'return');
    }
    stopScanner();
  };

  const fetchCirculationData = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const loansRes = await api.get('/circulation', { params: { status: 'Issued' } });
        const overdueRes = await api.get('/circulation', { params: { status: 'Overdue' } });
        const mergedLoans = [...(loansRes.data.data || []), ...(overdueRes.data.data || [])];
        setLoans(mergedLoans);

        const resRes = await api.get('/circulation', { params: { status: 'Reserved' } });
        setReservations(resRes.data.data || []);

        const finesRes = await api.get('/reports/export/fines');
        setFines(finesRes.data.data || []);

        // Fetch complete history logs for Admin
        const exportRes = await api.get('/reports/export/circulation');
        if (exportRes.data.success) {
          setHistoryLog(exportRes.data.data || []);
        }
      } else {
        const { data } = await api.get(`/members/${user.id}`);
        if (data.success) {
          setMemberLoans(data.activeCirculations.filter((c) => c.status === 'Issued' || c.status === 'Overdue'));
          setMemberReservations(data.activeCirculations.filter((c) => c.status === 'Reserved'));
          setMemberFines(data.fines);
          
          // Combine active circulations and history for member transaction log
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
      toast.error('Failed to load transaction records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCirculationData();
  }, []);

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/circulation/issue', issueForm);
      if (data.success) {
        toast.success('Book issued successfully!');
        setIssueForm({ membershipId: '', accessionNumber: '', customDueDate: '' });
        setMemberSearch('');
        setSelectedMember(null);
        setBookSearch('');
        setSelectedBook(null);
        setAvailableCopies([]);
        fetchCirculationData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to issue book');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/circulation/return', returnForm);
      if (data.success) {
        toast.success('Book returned successfully!');
        setReturnForm({ accessionNumber: '', condition: 'Available', remarks: '' });
        setReturnBookSearch('');
        setSelectedReturnBook(null);
        setIssuedCopies([]);
        fetchCirculationData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to return book');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenew = async (id) => {
    try {
      const { data } = await api.post(`/circulation/${id}/renew`);
      if (data.success) {
        toast.success(data.message);
        fetchCirculationData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to renew checkout');
    }
  };

  const handleCancelReservation = async (id) => {
    if (!window.confirm('Cancel reservation hold?')) return;
    try {
      const { data } = await api.post(`/circulation/reservations/${id}/cancel`);
      if (data.success) {
        toast.success(data.message);
        fetchCirculationData();
      }
    } catch (err) {
      toast.error('Failed to cancel reservation');
    }
  };

  const handlePayFine = async (fineId) => {
    const method = window.prompt('Enter payment method (Cash, Card, Online):', 'Cash');
    if (!method) return;
    try {
      const { data } = await api.post(`/circulation/fines/${fineId}/pay`, { paymentMethod: method });
      if (data.success) {
        toast.success('Fine payment completed successfully!');
        fetchCirculationData();
      }
    } catch (err) {
      toast.error('Failed to process fine payment');
    }
  };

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
    link.setAttribute("download", `Library_Circulation_History_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Excel-compatible CSV exported successfully!');
  };

  // Local Search filter for History Log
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

  // Local Search filter for Active Loans
  const filteredLoans = (isAdmin ? loans : memberLoans).filter((loan) => {
    if (!loansSearch.trim()) return true;
    const searchRegex = new RegExp(loansSearch, 'i');
    return (
      (loan.member && (searchRegex.test(loan.member.name) || searchRegex.test(loan.member.membershipId))) ||
      (loan.book && searchRegex.test(loan.book.title)) ||
      (loan.inventory && searchRegex.test(loan.inventory.accessionNumber)) ||
      (loan.status && searchRegex.test(loan.status))
    );
  });

  // Stats Counters
  const activeLoansCount = loans.filter(l => l.status === 'Issued').length;
  const overdueLoansCount = loans.filter(l => l.status === 'Overdue').length;
  const queueCount = reservations.length;
  const totalUnpaidFines = fines.filter(f => f.status === 'Unpaid').reduce((sum, f) => sum + f.amount, 0);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-muted rounded-md w-1/4"></div>
        <div className="h-12 bg-muted rounded-xl"></div>
        <div className="h-64 bg-muted rounded-2xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">{t('circulation')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAdmin
              ? 'Issue desk, check-in terminal, hold queues, and fine collection.'
              : 'Track your personal active loans, reservations, and outstanding dues.'}
          </p>
        </div>
        <button
          onClick={fetchCirculationData}
          className="p-2 border border-border rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors bg-card"
          title="Refresh Data"
        >
          <Loader2 className="animate-spin" size={16} />
        </button>
      </div>

      {/* KPI Stats Widgets (Only for Admin) */}
      {isAdmin && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-blue-500/50 transition-all duration-300">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground">Active Loans</span>
              <ArrowRightLeft className="text-blue-500" size={18} />
            </div>
            <h3 className="text-2xl font-extrabold font-display mt-2 text-blue-600 dark:text-blue-400">{activeLoansCount}</h3>
            <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-blue-500 group-hover:scale-110 transition-transform duration-300">
              <ArrowRightLeft size={80} />
            </div>
          </div>

          <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-rose-500/50 transition-all duration-300">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground">Overdue Books</span>
              <Clock className="text-rose-500" size={18} />
            </div>
            <h3 className="text-2xl font-extrabold font-display mt-2 text-rose-600 dark:text-rose-400">{overdueLoansCount}</h3>
            <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-rose-500 group-hover:scale-110 transition-transform duration-300">
              <Clock size={80} />
            </div>
          </div>

          <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-purple-500/50 transition-all duration-300">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground">Hold Queue</span>
              <Layers className="text-purple-500" size={18} />
            </div>
            <h3 className="text-2xl font-extrabold font-display mt-2 text-purple-600 dark:text-purple-400">{queueCount}</h3>
            <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-purple-500 group-hover:scale-110 transition-transform duration-300">
              <Layers size={80} />
            </div>
          </div>

          <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-emerald-500/50 transition-all duration-300">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground">Outstanding Fines</span>
              <DollarSign className="text-emerald-500" size={18} />
            </div>
            <h3 className="text-2xl font-extrabold font-display mt-2 text-emerald-600 dark:text-emerald-400">₹{totalUnpaidFines}</h3>
            <div className="absolute right-[-10px] bottom-[-10px] opacity-5 text-emerald-500 group-hover:scale-110 transition-transform duration-300">
              <DollarSign size={80} />
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-border flex gap-6 select-none overflow-x-auto whitespace-nowrap scrollbar-none">
        {isAdmin ? (
          <>
            <button
              onClick={() => setActiveTab('desk')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'desk' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <UserCheck size={16} /> Circulation Desk
            </button>
            <button
              onClick={() => setActiveTab('loans')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${
                activeTab === 'loans' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Active Loans ({loans.length})
            </button>
            <button
              onClick={() => setActiveTab('reservations')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${
                activeTab === 'reservations' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Hold Queue ({reservations.length})
            </button>
            <button
              onClick={() => setActiveTab('fines')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${
                activeTab === 'fines' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Fine Management ({fines.filter(f => f.status === 'Unpaid').length} Pending)
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <History size={16} /> Transaction History
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setActiveTab('loans')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${
                activeTab === 'loans' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              My Loans ({memberLoans.length})
            </button>
            <button
              onClick={() => setActiveTab('reservations')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${
                activeTab === 'reservations' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              My Reservations ({memberReservations.length})
            </button>
            <button
              onClick={() => setActiveTab('fines')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${
                activeTab === 'fines' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              My Fines ({memberFines.filter(f => f.status === 'Unpaid').length} Pending)
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <History size={16} /> My History Log
            </button>
          </>
        )}
      </div>

      {/* Tabs Content */}
      <div className="space-y-6">
        
        {/* CIRCULATION DESK (Issue & Return Combined Console) */}
        {isAdmin && activeTab === 'desk' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* Action forms card */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-card border border-border p-6 rounded-3xl shadow-sm">
                
                {/* Mode Selectors */}
                <div className="flex gap-4 border-b border-border pb-4 mb-6">
                  <button
                    type="button"
                    onClick={() => setDeskAction('issue')}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                      deskAction === 'issue'
                        ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    Check Out (Issue Book)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeskAction('return')}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                      deskAction === 'return'
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    Check In (Return Book)
                  </button>
                </div>

                {/* Desk Form Container */}
                {deskAction === 'issue' ? (
                  /* ISSUE FORM */
                  <form onSubmit={handleIssueSubmit} className="space-y-4">
                    <div className="space-y-1 relative">
                      <label className="text-xs font-bold text-muted-foreground">Select Member (Search by Name, Email, or ID)</label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            required
                            placeholder="Type Name, Email or ID to search..."
                            className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                            value={memberSearch}
                            onChange={(e) => {
                              setMemberSearch(e.target.value);
                              setShowSuggestions(true);
                              if (!e.target.value) {
                                setSelectedMember(null);
                                setIssueForm(prev => ({ ...prev, membershipId: '' }));
                              }
                            }}
                            onFocus={() => setShowSuggestions(true)}
                          />
                          
                          {/* Floating Suggestion Box */}
                          {showSuggestions && memberSuggestions.length > 0 && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-border">
                              {memberSuggestions.map((m) => (
                                <button
                                  key={m._id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedMember(m);
                                    setIssueForm(prev => ({ ...prev, membershipId: m.membershipId }));
                                    setMemberSearch(`${m.name} (${m.membershipId})`);
                                    setShowSuggestions(false);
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
                        
                        <button
                          type="button"
                          onClick={() => startScanner('membershipId')}
                          className="px-3 bg-muted border border-border rounded-xl hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center shrink-0"
                          title="Scan QR Membership ID"
                        >
                          <Scan size={18} />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 relative">
                      <label className="text-xs font-bold text-muted-foreground">Select Book (Search by Title or Code)</label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            required
                            placeholder="Type Book Title or Code to search..."
                            className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                            value={bookSearch}
                            onChange={(e) => {
                              setBookSearch(e.target.value);
                              setShowBookSuggestions(true);
                              if (!e.target.value) {
                                setSelectedBook(null);
                                setAvailableCopies([]);
                                setIssueForm(prev => ({ ...prev, accessionNumber: '' }));
                              }
                            }}
                            onFocus={() => setShowBookSuggestions(true)}
                          />
                          
                          {/* Floating Book Suggestion Box */}
                          {showBookSuggestions && bookSuggestions.length > 0 && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-border">
                              {bookSuggestions.map((b) => (
                                <button
                                  key={b._id}
                                  type="button"
                                  onClick={async () => {
                                    setSelectedBook(b);
                                    setBookSearch(`${b.title} (${b.bookCode})`);
                                    setShowBookSuggestions(false);
                                    try {
                                      const details = await api.get(`/books/${b._id}`);
                                      if (details.data.success) {
                                        const copies = details.data.copies || [];
                                        const avail = copies.filter(c => c.status === 'Available');
                                        setAvailableCopies(avail);
                                        if (avail.length > 0) {
                                          setIssueForm(prev => ({ ...prev, accessionNumber: avail[0].accessionNumber }));
                                        } else {
                                          setIssueForm(prev => ({ ...prev, accessionNumber: '' }));
                                        }
                                      }
                                    } catch (err) {
                                      toast.error('Failed to load book copies');
                                    }
                                  }}
                                  className="w-full text-left px-4 py-2.5 hover:bg-muted/40 transition-colors flex flex-col"
                                >
                                  <span className="text-sm font-semibold text-foreground">{b.title}</span>
                                  <span className="text-[10px] text-muted-foreground">Code: {b.bookCode} • Author: {b.authors.join(', ')}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => startScanner('accessionNumberIssue')}
                          className="px-3 bg-muted border border-border rounded-xl hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center shrink-0"
                          title="Scan Book Barcode"
                        >
                          <Scan size={18} />
                        </button>
                      </div>
                    </div>

                    {selectedBook && (
                      <div className="space-y-1 mt-2 animate-fadeIn">
                        <label className="text-xs font-bold text-muted-foreground">Select Physical Copy (Accession Number)</label>
                        {availableCopies.length === 0 ? (
                          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 p-3 rounded-xl text-xs flex items-center gap-2">
                            <AlertCircle size={16} /> No copies available to issue (Out of stock)
                          </div>
                        ) : (
                          <select
                            required
                            className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm text-foreground"
                            value={issueForm.accessionNumber}
                            onChange={(e) => setIssueForm({ ...issueForm, accessionNumber: e.target.value })}
                          >
                            {availableCopies.map((copy) => (
                              <option key={copy._id} value={copy.accessionNumber}>
                                {copy.accessionNumber} ({copy.status})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}

                    <div className="space-y-1 mt-2">
                      <label className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                        Custom Due Date <span className="text-[10px] text-muted-foreground font-normal">(Optional - default settings apply if empty)</span>
                      </label>
                      <input
                        type="date"
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                        value={issueForm.customDueDate}
                        onChange={(e) => setIssueForm({ ...issueForm, customDueDate: e.target.value })}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || (selectedBook && availableCopies.length === 0)}
                      className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover-scale disabled:opacity-60 mt-4"
                    >
                      {submitting ? <Loader2 className="animate-spin" size={18} /> : 'Process Loan'}
                    </button>
                  </form>
                ) : (
                  /* RETURN FORM */
                  <form onSubmit={handleReturnSubmit} className="space-y-4">
                    <div className="space-y-1 relative">
                      <label className="text-xs font-bold text-muted-foreground">Select Book to Return (Search by Title or Code)</label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            required
                            placeholder="Type Book Title or Code to search..."
                            className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                            value={returnBookSearch}
                            onChange={(e) => {
                              setReturnBookSearch(e.target.value);
                              setShowReturnBookSuggestions(true);
                              if (!e.target.value) {
                                setSelectedReturnBook(null);
                                setIssuedCopies([]);
                                setReturnForm(prev => ({ ...prev, accessionNumber: '' }));
                              }
                            }}
                            onFocus={() => setShowReturnBookSuggestions(true)}
                          />
                          
                          {/* Floating Book Suggestion Box */}
                          {showReturnBookSuggestions && returnBookSuggestions.length > 0 && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-border">
                              {returnBookSuggestions.map((b) => (
                                <button
                                  key={b._id}
                                  type="button"
                                  onClick={async () => {
                                    setSelectedReturnBook(b);
                                    setReturnBookSearch(`${b.title} (${b.bookCode})`);
                                    setShowReturnBookSuggestions(false);
                                    try {
                                      const details = await api.get(`/books/${b._id}`);
                                      if (details.data.success) {
                                        const copies = details.data.copies || [];
                                        const issued = copies.filter(c => c.status === 'Issued' || c.status === 'Overdue');
                                        setIssuedCopies(issued);
                                        if (issued.length > 0) {
                                          setReturnForm(prev => ({ ...prev, accessionNumber: issued[0].accessionNumber }));
                                        } else {
                                          setReturnForm(prev => ({ ...prev, accessionNumber: '' }));
                                        }
                                      }
                                    } catch (err) {
                                      toast.error('Failed to load book copies');
                                    }
                                  }}
                                  className="w-full text-left px-4 py-2.5 hover:bg-muted/40 transition-colors flex flex-col"
                                >
                                  <span className="text-sm font-semibold text-foreground">{b.title}</span>
                                  <span className="text-[10px] text-muted-foreground">Code: {b.bookCode} • Author: {b.authors.join(', ')}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => startScanner('accessionNumberReturn')}
                          className="px-3 bg-muted border border-border rounded-xl hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center shrink-0"
                          title="Scan Book Barcode"
                        >
                          <Scan size={18} />
                        </button>
                      </div>
                    </div>

                    {selectedReturnBook && (
                      <div className="space-y-1 mt-2 animate-fadeIn">
                        <label className="text-xs font-bold text-muted-foreground">Select Physical Copy to Return (Accession Number)</label>
                        {issuedCopies.length === 0 ? (
                          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 p-3 rounded-xl text-xs flex items-center gap-2">
                            <AlertCircle size={16} /> No copies of this book are currently issued.
                          </div>
                        ) : (
                          <select
                            required
                            className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm text-foreground"
                            value={returnForm.accessionNumber}
                            onChange={(e) => setReturnForm({ ...returnForm, accessionNumber: e.target.value })}
                          >
                            {issuedCopies.map((copy) => (
                              <option key={copy._id} value={copy.accessionNumber}>
                                {copy.accessionNumber} ({copy.status})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-muted-foreground">Return Status / Condition</label>
                      <select
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm text-foreground"
                        value={returnForm.condition}
                        onChange={(e) => setReturnForm({ ...returnForm, condition: e.target.value })}
                      >
                        <option value="Available">Perfect (Available)</option>
                        <option value="Damaged">Damaged (Requires Repair / Fine)</option>
                        <option value="Lost">Lost (Triggers Fine penalty)</option>
                        <option value="Repair">Needs Repair</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-muted-foreground">Remarks</label>
                      <textarea
                        placeholder="Any physical notes or condition logs..."
                        className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2 text-sm h-20 text-foreground"
                        value={returnForm.remarks}
                        onChange={(e) => setReturnForm({ ...returnForm, remarks: e.target.value })}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || (selectedReturnBook && issuedCopies.length === 0)}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover-scale disabled:opacity-60 mt-4"
                    >
                      {submitting ? <Loader2 className="animate-spin" size={18} /> : 'Process Return'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Sidebar live assists info panel */}
            <div className="space-y-6">
              
              {/* Member Assist Detail Card */}
              {deskAction === 'issue' && (
                <div className="bg-card border border-border p-5 rounded-3xl shadow-sm space-y-4">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck size={14} className="text-primary" /> Live Member Assist
                  </h3>
                  {selectedMember ? (
                    <div className="space-y-4 animate-fadeIn">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg border border-primary/20 shrink-0">
                          {selectedMember.photo ? (
                            <img src={selectedMember.photo} alt={selectedMember.name} className="w-full h-full object-cover rounded-2xl" />
                          ) : (
                            selectedMember.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-foreground text-sm truncate">{selectedMember.name}</h4>
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider ${
                            selectedMember.status === 'active' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          }`}>
                            {selectedMember.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      
                      <div className="border-t border-border pt-3 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">ID Code:</span>
                          <span className="font-mono font-bold text-foreground">{selectedMember.membershipId}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Email Address:</span>
                          <span className="text-foreground truncate max-w-[150px]">{selectedMember.email}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Dynamic Fines:</span>
                          <span className={`font-bold ${fines.filter(f => f.member?._id === selectedMember._id && f.status === 'Unpaid').length > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                            ₹{fines.filter(f => f.member?._id === selectedMember._id && f.status === 'Unpaid').reduce((sum, f) => sum + f.amount, 0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-xs text-muted-foreground border-2 border-dashed border-border rounded-2xl flex flex-col items-center justify-center gap-2">
                      <UserCheck size={28} className="text-muted-foreground/30" />
                      <span>Select a member to inspect status</span>
                    </div>
                  )}
                </div>
              )}

              {/* Book Assist Detail Card */}
              <div className="bg-card border border-border p-5 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen size={14} className="text-primary" /> Live Book Assist
                </h3>
                {(deskAction === 'issue' ? selectedBook : selectedReturnBook) ? (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="flex gap-3">
                      <div className="w-10 h-14 rounded bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden border border-border">
                        {(deskAction === 'issue' ? selectedBook : selectedReturnBook).images?.length > 0 ? (
                          <img src={(deskAction === 'issue' ? selectedBook : selectedReturnBook).images[0]} alt="Book Cover" className="w-full h-full object-cover" />
                        ) : (
                          <BookOpen size={16} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-foreground text-sm line-clamp-2">{(deskAction === 'issue' ? selectedBook : selectedReturnBook).title}</h4>
                        <p className="text-[11px] text-muted-foreground truncate">By {(deskAction === 'issue' ? selectedBook : selectedReturnBook).authors?.join(', ')}</p>
                      </div>
                    </div>
                    
                    <div className="border-t border-border pt-3 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Book Code:</span>
                        <span className="font-mono text-foreground font-semibold">{(deskAction === 'issue' ? selectedBook : selectedReturnBook).bookCode}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Available copies:</span>
                        <span className="text-foreground font-semibold">
                          {deskAction === 'issue' ? availableCopies.length : issuedCopies.length} copies
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Shelf Position:</span>
                        <span className="text-foreground font-semibold">
                          {(deskAction === 'issue' ? selectedBook : selectedReturnBook).location 
                            ? `Floor ${(deskAction === 'issue' ? selectedBook : selectedReturnBook).location.floor}, Rack ${(deskAction === 'issue' ? selectedBook : selectedReturnBook).location.rack}` 
                            : 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-xs text-muted-foreground border-2 border-dashed border-border rounded-2xl flex flex-col items-center justify-center gap-2">
                    <BookOpen size={28} className="text-muted-foreground/30" />
                    <span>Select a book to inspect copies</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE LOANS LIST TAB */}
        {activeTab === 'loans' && (
          <div className="space-y-4">
            {/* Options bar */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative flex-1 max-w-md w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <input
                  type="text"
                  placeholder="Search active loans by member, book title, accession number..."
                  className="w-full bg-card border border-border rounded-xl py-2.5 pl-11 pr-4 text-sm focus:outline-none focus:border-primary text-foreground shadow-sm"
                  value={loansSearch}
                  onChange={(e) => setLoansSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="p-5 border-b border-border flex justify-between items-center">
                <h2 className="text-lg font-bold font-display">Active Checked Out Books</h2>
                {loansSearch && (
                  <span className="text-xs font-mono bg-muted px-2.5 py-1 rounded-lg text-muted-foreground">
                    {filteredLoans.length} Found
                  </span>
                )}
              </div>
              {((isAdmin ? loans : memberLoans).length === 0) ? (
                <div className="text-center py-12 text-sm text-muted-foreground">No active checkout records found.</div>
              ) : filteredLoans.length === 0 ? (
                <div className="text-center py-12 text-sm text-muted-foreground">No active checkout records matched your search query.</div>
              ) : (
                <div className="overflow-x-auto font-sans">
                  <table className="w-full text-left text-sm whitespace-nowrap lg:whitespace-normal">
                    <thead className="bg-muted/10 border-b border-border">
                      <tr className="text-xs text-muted-foreground uppercase font-bold">
                        {isAdmin && <th className="p-4">Member Info</th>}
                        <th className="p-4">Book Title</th>
                        <th className="p-4">Accession #</th>
                        <th className="p-4">Issue Date</th>
                        <th className="p-4">Due Date</th>
                        <th className="p-4">Renews</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredLoans.map((loan) => (
                        <tr key={loan._id} className="hover:bg-muted/10 transition-colors">
                          {isAdmin && (
                            <td className="p-4">
                              <span className="font-semibold text-foreground block text-sm">{loan.member?.name}</span>
                              <span className="text-[10px] text-muted-foreground font-mono">{loan.member?.membershipId}</span>
                            </td>
                          )}
                          <td className="p-4">
                            <div className="flex items-center gap-2 max-w-[200px] md:max-w-xs">
                              <div className="w-6 h-8 rounded bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px] shrink-0 overflow-hidden">
                                {loan.book?.images?.length > 0 ? (
                                  <img src={loan.book.images[0]} alt="Book Cover" className="w-full h-full object-cover" />
                                ) : (
                                  <BookOpen size={12} />
                                )}
                              </div>
                              <span className="font-semibold text-foreground truncate">{loan.book?.title}</span>
                            </div>
                          </td>
                          <td className="p-4 font-mono text-xs font-bold text-primary">{loan.inventory?.accessionNumber}</td>
                          <td className="p-4 text-xs text-muted-foreground">{new Date(loan.issueDate).toLocaleDateString()}</td>
                          <td className="p-4 text-xs text-muted-foreground font-bold">{new Date(loan.dueDate).toLocaleDateString()}</td>
                          <td className="p-4 text-xs text-muted-foreground">{loan.renewCount}</td>
                          <td className="p-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              loan.status === 'Overdue' 
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' 
                                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                            }`}>
                              {loan.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleRenew(loan._id)}
                              className="px-3 py-1.5 bg-muted hover:bg-muted-foreground/10 text-foreground font-semibold rounded-lg text-xs transition-colors"
                            >
                              Renew
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* RESERVATIONS QUEUE TAB */}
        {activeTab === 'reservations' && (
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-border">
              <h2 className="text-lg font-bold font-display">Active Hold Reservations Queue</h2>
            </div>
            {((isAdmin ? reservations : memberReservations).length === 0) ? (
              <div className="text-center py-12 text-sm text-muted-foreground">No pending holds catalogued.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap lg:whitespace-normal">
                  <thead className="bg-muted/10 border-b border-border">
                    <tr className="text-xs text-muted-foreground uppercase font-bold">
                      {isAdmin && <th className="p-4">Member Info</th>}
                      <th className="p-4">Book Title</th>
                      <th className="p-4">Reservation Date</th>
                      <th className="p-4">Hold Expiry</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(isAdmin ? reservations : memberReservations).map((res) => (
                      <tr key={res._id} className="hover:bg-muted/10 transition-colors">
                        {isAdmin && (
                          <td className="p-4">
                            <span className="font-semibold text-foreground block text-sm">{res.member?.name}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{res.member?.membershipId}</span>
                          </td>
                        )}
                        <td className="p-4 font-semibold text-foreground max-w-xs truncate">{res.book?.title}</td>
                        <td className="p-4 text-xs text-muted-foreground">{new Date(res.createdAt).toLocaleDateString()}</td>
                        <td className="p-4 text-xs text-muted-foreground">{new Date(res.reservationExpiryDate).toLocaleDateString()}</td>
                        <td className="p-4">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            {res.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleCancelReservation(res._id)}
                            className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-semibold rounded-lg text-xs transition-colors"
                          >
                            Cancel Hold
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

        {/* FINES MANAGEMENT TAB */}
        {activeTab === 'fines' && (
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-border">
              <h2 className="text-lg font-bold font-display">Library Penalty Fines Log</h2>
            </div>
            {((isAdmin ? fines : memberFines).length === 0) ? (
              <div className="text-center py-12 text-sm text-muted-foreground">No fine logs registered.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap lg:whitespace-normal">
                  <thead className="bg-muted/10 border-b border-border">
                    <tr className="text-xs text-muted-foreground uppercase font-bold">
                      {isAdmin && <th className="p-4">Member Info</th>}
                      <th className="p-4">Book Title</th>
                      <th className="p-4">Penalty Reason</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">Payment Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(isAdmin ? fines : memberFines).map((fine) => (
                      <tr key={fine._id} className="hover:bg-muted/10 transition-colors">
                        {isAdmin && (
                          <td className="p-4">
                            <span className="font-semibold text-foreground block text-sm">{fine.member?.name}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{fine.member?.membershipId}</span>
                          </td>
                        )}
                        <td className="p-4 font-semibold text-foreground max-w-xs truncate">
                          {fine.circulation?.book?.title || 'Damage/Loss Adjustment'}
                        </td>
                        <td className="p-4 text-xs text-muted-foreground">{fine.reason}</td>
                        <td className="p-4 font-bold text-rose-500">₹{fine.amount}</td>
                        <td className="p-4">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            fine.status === 'Paid' 
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          }`}>
                            {fine.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          {fine.status === 'Unpaid' && isAdmin ? (
                            <button
                              onClick={() => handlePayFine(fine._id)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs hover-scale transition-colors"
                            >
                              Collect Fee
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground font-medium">
                              {fine.status === 'Paid' ? `Paid via ${fine.paymentMethod || 'Cash'}` : 'Unpaid Hold'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}


        {/* TRANSACTION HISTORY LOG TAB */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {/* Options bar */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative flex-1 max-w-md w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <input
                  type="text"
                  placeholder="Search history by member, book title, status..."
                  className="w-full bg-card border border-border rounded-xl py-2.5 pl-11 pr-4 text-sm focus:outline-none focus:border-primary text-foreground shadow-sm"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
              </div>
            </div>

            {/* History Table */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="p-5 border-b border-border flex justify-between items-center">
                <h2 className="text-lg font-bold font-display">Recent Borrow & Return Logs</h2>
                <span className="text-xs font-mono bg-muted px-2.5 py-1 rounded-lg text-muted-foreground">
                  {filteredHistoryLog.length} Records
                </span>
              </div>
              {filteredHistoryLog.length === 0 ? (
                <div className="text-center py-16 text-sm text-muted-foreground">
                  No history records matched your search query.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap lg:whitespace-normal font-sans">
                    <thead className="bg-muted/10 border-b border-border">
                      <tr className="text-xs text-muted-foreground uppercase font-bold">
                        <th className="p-4">Receipt ID</th>
                        {isAdmin && <th className="p-4">Member Info</th>}
                        <th className="p-4">Book Title</th>
                        <th className="p-4">Accession #</th>
                        <th className="p-4">Type</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Return/Expiry Date</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Fine</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredHistoryLog.map((item) => (
                        <tr key={item._id} className="hover:bg-muted/10 transition-colors">
                          <td className="p-4 font-mono text-[11px] font-bold text-muted-foreground">
                            {item.receiptId || item._id.substring(0, 10).toUpperCase()}
                          </td>
                          {isAdmin && (
                            <td className="p-4">
                              <span className="font-semibold text-foreground block text-sm">{item.member?.name || 'N/A'}</span>
                              <span className="text-[10px] text-muted-foreground font-mono">{item.member?.membershipId || 'N/A'}</span>
                            </td>
                          )}
                          <td className="p-4">
                            <div className="flex items-center gap-2 max-w-[200px] md:max-w-xs">
                              <div className="w-6 h-8 rounded bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px] shrink-0 overflow-hidden">
                                {item.book?.images?.length > 0 ? (
                                  <img src={item.book.images[0]} alt="Book Cover" className="w-full h-full object-cover" />
                                ) : (
                                  <BookOpen size={12} />
                                )}
                              </div>
                              <span className="font-semibold text-foreground truncate">{item.book?.title || 'N/A'}</span>
                            </div>
                          </td>
                          <td className="p-4 font-mono text-xs font-bold text-primary">
                            {item.inventory?.accessionNumber || 'N/A'}
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.type === 'Issue' 
                                ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' 
                                : 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                            }`}>
                              {item.type}
                            </span>
                          </td>
                          <td className="p-4 text-xs text-muted-foreground">
                            {item.issueDate ? new Date(item.issueDate).toLocaleDateString() : new Date(item.createdAt).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-xs text-muted-foreground">
                            {item.returnDate 
                              ? new Date(item.returnDate).toLocaleDateString() 
                              : (item.reservationExpiryDate 
                                ? new Date(item.reservationExpiryDate).toLocaleDateString() 
                                : '-')}
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              item.status === 'Returned' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                              item.status === 'Issued' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                              item.status === 'Overdue' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' :
                              item.status === 'Cancelled' ? 'bg-slate-500/10 text-slate-600 dark:text-slate-400' :
                              'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="p-4 text-right font-bold text-xs text-rose-500">
                            {item.fineAmount ? `₹${item.fineAmount}` : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* CAMERA SCANNER MODAL */}
      {scannerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 overflow-hidden shadow-2xl relative">
            <button
              onClick={stopScanner}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-full transition-colors"
            >
              <X size={18} />
            </button>
            <div className="text-center mb-5">
              <h3 className="text-lg font-bold text-white font-display flex items-center justify-center gap-2">
                <Scan className="text-primary animate-pulse" size={20} />
                Live QR/Barcode Scanner
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Scanning for {scanTarget === 'membershipId' ? 'Membership ID' : 'Book Accession Number'}
              </p>
            </div>

            {/* Video / Scanning Viewport */}
            <div className="relative aspect-video w-full rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden mb-5">
              <video
                id="scanner-video"
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              {/* Scan Overlay Laser & Guides */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-28 border-2 border-primary/60 rounded-xl relative">
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary" />
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary" />
                  {/* Laser Red Line */}
                  <div className="absolute left-0 right-0 h-0.5 bg-rose-500 shadow-md shadow-rose-500 animate-[bounce_2s_infinite]" />
                </div>
              </div>
            </div>

            {/* Simulation Helpers */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                Detected / Mock Codes (Click to scan)
              </span>
              {scanTarget === 'membershipId' ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleMockScan('MEM-2026-0001')}
                    className="bg-slate-900 border border-slate-800 hover:border-primary text-xs font-mono py-2 rounded-xl text-slate-300 hover:text-white transition-all text-center"
                  >
                    MEM-2026-0001
                  </button>
                  <button
                    onClick={() => handleMockScan('MEM-2026-0002')}
                    className="bg-slate-900 border border-slate-800 hover:border-primary text-xs font-mono py-2 rounded-xl text-slate-300 hover:text-white transition-all text-center"
                  >
                    MEM-2026-0002
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleMockScan('ACC-BK01-001')}
                    className="bg-slate-900 border border-slate-800 hover:border-primary text-xs font-mono py-2 rounded-xl text-slate-300 hover:text-white transition-all text-center"
                  >
                    ACC-BK01-001
                  </button>
                  <button
                    onClick={() => handleMockScan('ACC-BK02-001')}
                    className="bg-slate-900 border border-slate-800 hover:border-primary text-xs font-mono py-2 rounded-xl text-slate-300 hover:text-white transition-all text-center"
                  >
                    ACC-BK02-001
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Circulation;
