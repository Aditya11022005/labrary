import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Search, 
  Plus, 
  Filter, 
  Edit, 
  Trash, 
  PlusCircle, 
  Check, 
  HelpCircle, 
  BookOpen, 
  AlertCircle, 
  X,
  FileSpreadsheet,
  Upload,
  Info,
  CheckCircle,
  FileText
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Books = () => {
  const { t } = useTranslation();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [categoriesList, setCategoriesList] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal / Form state
  const [showModal, setShowModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [readingBook, setReadingBook] = useState(null);
  const [readerPage, setReaderPage] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    isbn: '',
    bookCode: '',
    categories: '',
    authors: '',
    publishers: '',
    language: 'English',
    edition: '1st',
    volume: '1',
    keywords: '',
    bookSource: 'Purchased',
    floor: '',
    section: '',
    rack: '',
    shelf: '',
    quantity: 1, // Initial inventory copies
  });

  // Bulk Import state
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkCSVText, setBulkCSVText] = useState('');
  const [bulkBooks, setBulkBooks] = useState([]);
  const [bulkErrors, setBulkErrors] = useState([]);
  const [bulkUploading, setBulkUploading] = useState(false);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const canEdit = user.role === 'librarian' || user.role === 'staff';

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/books', {
        params: {
          search,
          category,
          page,
          limit: 8,
        },
      });
      if (data.success) {
        setBooks(data.data);
        setTotalPages(data.totalPages);
      }
    } catch (err) {
      toast.error('Failed to load books catalog');
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const { data } = await api.get('/books/metadata/lists');
      if (data.success) {
        setCategoriesList(data.data.categories || []);
      }
    } catch (err) {
      console.log('Failed to fetch lists metadata');
    }
  };

  useEffect(() => {
    fetchBooks();
  }, [search, category, page]);

  useEffect(() => {
    if (canEdit) fetchMetadata();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleEditClick = (book) => {
    setEditingBook(book);
    setFormData({
      title: book.title,
      isbn: book.isbn,
      bookCode: book.bookCode,
      categories: book.categories.join(', '),
      authors: book.authors.join(', '),
      publishers: book.publishers.join(', '),
      language: book.language,
      edition: book.edition,
      volume: book.volume,
      keywords: book.keywords.join(', '),
      bookSource: book.bookSource,
      floor: book.location?.floor || '',
      section: book.location?.section || '',
      rack: book.location?.rack || '',
      shelf: book.location?.shelf || '',
      quantity: book.quantity, // Readonly/not used in update
    });
    setShowModal(true);
  };

  const handleCreateClick = () => {
    setEditingBook(null);
    setFormData({
      title: '',
      isbn: '',
      bookCode: '',
      categories: '',
      authors: '',
      publishers: '',
      language: 'English',
      edition: '1st',
      volume: '1',
      keywords: '',
      bookSource: 'Purchased',
      floor: '',
      section: '',
      rack: '',
      shelf: '',
      quantity: 1,
    });
    setShowModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      location: {
        floor: formData.floor,
        section: formData.section,
        rack: formData.rack,
        shelf: formData.shelf,
      },
    };

    try {
      if (editingBook) {
        const { data } = await api.put(`/books/${editingBook._id}`, payload);
        if (data.success) {
          toast.success('Book details updated successfully');
          fetchBooks();
          setShowModal(false);
        }
      } else {
        const { data } = await api.post('/books', payload);
        if (data.success) {
          toast.success('Book registered successfully');
          fetchBooks();
          setShowModal(false);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit form');
    }
  };

  const handleDeleteBook = async (id) => {
    if (!window.confirm('Are you sure you want to delete this book? This will also delete all of its physical copies.')) return;
    try {
      const { data } = await api.delete(`/books/${id}`);
      if (data.success) {
        toast.success(data.message);
        fetchBooks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete book');
    }
  };

  const handleReserveBook = async (bookId) => {
    try {
      const { data } = await api.post('/circulation/reserve', { bookId });
      if (data.success) {
        toast.success('Hold reservation placed successfully! Check your email.');
        fetchBooks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reserve book');
    }
  };

  const handleAddCopies = async (book) => {
    const count = window.prompt(`How many copies do you want to add for "${book.title}"?`, '1');
    if (!count || isNaN(count) || Number(count) < 1) return;

    try {
      const { data } = await api.post(`/books/${book._id}/copies`, { count: Number(count) });
      if (data.success) {
        toast.success(data.message || 'Physical copies added successfully');
        fetchBooks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add copies');
    }
  };

  // CSV parsing logic for Bulk Book Add
  const handleCSVParse = (text) => {
    if (!text.trim()) {
      setBulkBooks([]);
      return;
    }
    const lines = text.split('\n');
    if (lines.length < 2) return;
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const parsed = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      // Basic CSV splitter handling quotes
      const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
      const cleanFields = matches.map(f => f.replace(/^"|"$/g, '').trim());
      
      const bookObj = {
        title: '',
        isbn: '',
        bookCode: '',
        authors: '',
        publishers: '',
        categories: '',
        floor: '',
        section: '',
        rack: '',
        shelf: '',
        quantity: 1
      };

      headers.forEach((header, index) => {
        const val = cleanFields[index] || '';
        if (header.includes('title')) bookObj.title = val;
        else if (header.includes('isbn')) bookObj.isbn = val;
        else if (header.includes('bookcode') || header.includes('code')) bookObj.bookCode = val;
        else if (header.includes('author')) bookObj.authors = val;
        else if (header.includes('publisher')) bookObj.publishers = val;
        else if (header.includes('category') || header.includes('categories')) bookObj.categories = val;
        else if (header.includes('floor')) bookObj.floor = val;
        else if (header.includes('section')) bookObj.section = val;
        else if (header.includes('rack')) bookObj.rack = val;
        else if (header.includes('shelf')) bookObj.shelf = val;
        else if (header.includes('quantity') || header.includes('qty')) bookObj.quantity = Number(val) || 1;
      });
      
      parsed.push(bookObj);
    }
    setBulkBooks(parsed);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast.error('Only CSV files (.csv) are supported.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      setBulkCSVText(text);
      handleCSVParse(text);
      toast.success(`${file.name} successfully imported!`);
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const csvContent = "Title,ISBN,BookCode,Authors,Publishers,Categories,Floor,Section,Rack,Shelf,Quantity\n"
      + "The Great Gatsby,9780743273565,BK-GATSBY,F. Scott Fitzgerald,Scribner,Fiction,1,A,2,4,3\n"
      + "To Kill a Mockingbird,9780061120084,BK-MOCKING,Harper Lee,J. B. Lippincott & Co.,Classic,1,B,3,2,5";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "bulk_book_import_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Template CSV downloaded!');
  };

  const handleLoadSample = () => {
    const sample = "Title,ISBN,BookCode,Authors,Publishers,Categories,Floor,Section,Rack,Shelf,Quantity\n"
      + "The Great Gatsby,9780743273565,BK-GATSBY,F. Scott Fitzgerald,Scribner,Fiction,1,A,2,4,3\n"
      + "To Kill a Mockingbird,9780061120084,BK-MOCKING,Harper Lee,J. B. Lippincott & Co.,Classic,1,B,3,2,5\n"
      + "1984,9780451524935,BK-1984,George Orwell,Secker & Warburg,Dystopian,2,C,1,3,4";
    setBulkCSVText(sample);
    handleCSVParse(sample);
  };

  const handleBulkSubmit = async () => {
    if (bulkBooks.length === 0) {
      toast.error('No book data identified to import.');
      return;
    }
    setBulkUploading(true);
    setBulkErrors([]);
    try {
      const { data } = await api.post('/books/bulk', { books: bulkBooks });
      if (data.success) {
        toast.success(`Successfully imported ${data.createdCount} books!`);
        if (data.errors && data.errors.length > 0) {
          setBulkErrors(data.errors);
          toast.warn(`${data.errors.length} items failed to import. Check error box.`);
        } else {
          setShowBulkModal(false);
          setBulkCSVText('');
          setBulkBooks([]);
        }
        fetchBooks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process bulk upload');
    } finally {
      setBulkUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">{t('books')}</h1>
          <p className="text-sm text-muted-foreground mt-1">Search or adjust physical records in the library catalogue.</p>
        </div>

        {canEdit && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowBulkModal(true)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-3 rounded-xl text-xs hover-scale shadow-sm shadow-indigo-500/20 self-start sm:self-auto"
            >
              <PlusCircle size={16} /> Bulk Add
            </button>
            <button
              onClick={handleCreateClick}
              className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-5 py-3 rounded-xl text-xs hover-scale shadow-sm shadow-primary/20 self-start sm:self-auto"
            >
              <Plus size={16} /> Register New Title
            </button>
          </div>
        )}
      </div>

      {/* Filters and search */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder="Search by Title, Author, ISBN, Book Code..."
            className="w-full bg-card border border-border rounded-xl py-3 pl-11 pr-4 text-sm focus:outline-none focus:border-primary transition-colors"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div>
          <div className="relative">
            <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <select
              className="w-full bg-card border border-border rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-primary transition-colors appearance-none cursor-pointer"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categoriesList.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Catalogue Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-card border border-border h-80 rounded-3xl"></div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="text-center py-16 bg-card border border-border rounded-3xl">
          <BookOpen className="mx-auto text-muted-foreground/30 mb-4" size={48} />
          <p className="text-sm font-semibold text-muted-foreground">No catalog matches found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {books.map((book) => (
            <div
              key={book._id}
              className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-300 flex flex-col justify-between group relative"
            >
              {/* Card Main Info */}
              <div className="p-5 space-y-4">
                {/* Cover Image Sample */}
                <div className="w-full h-40 bg-muted rounded-2xl flex items-center justify-center text-muted-foreground overflow-hidden border border-border relative">
                  {book.images && book.images.length > 0 ? (
                    <img src={book.images[0]} alt={book.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <BookOpen size={32} className="opacity-40" />
                      <span className="text-[10px] font-bold tracking-wider uppercase opacity-40">Sample Copy</span>
                    </div>
                  )}
                  <span className="absolute top-2 right-2 bg-slate-900/80 text-white font-mono text-[9px] px-2 py-0.5 rounded-full font-bold">
                    {book.bookCode}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors" title={book.title}>
                    {book.title}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate">By {book.authors.join(', ')}</p>
                </div>

                {/* Location Tags */}
                <div className="flex flex-wrap gap-1">
                  <span className="bg-muted px-2 py-0.5 rounded-md text-[10px] font-semibold text-muted-foreground">
                    {book.language}
                  </span>
                  {book.categories.slice(0, 2).map((c) => (
                    <span key={c} className="bg-primary/5 text-primary border border-primary/10 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              {/* Status details & actions */}
              <div className="p-5 border-t border-border bg-muted/10 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-semibold">Available Stock:</span>
                  <span className={`font-extrabold ${book.availableCount > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {book.availableCount} / {book.quantity} copies
                  </span>
                </div>

                {/* Grid layout for Shelf info */}
                {book.location && (
                  <div className="bg-card/60 p-2 rounded-xl border border-border text-[10px] grid grid-cols-2 gap-1 text-muted-foreground">
                    <div>Floor: <strong className="text-foreground">{book.location.floor || '-'}</strong></div>
                    <div>Section: <strong className="text-foreground">{book.location.section || '-'}</strong></div>
                    <div>Rack: <strong className="text-foreground">{book.location.rack || '-'}</strong></div>
                    <div>Shelf: <strong className="text-foreground">{book.location.shelf || '-'}</strong></div>
                  </div>
                )}

                <div className="flex gap-2 pt-1.5">
                  {canEdit ? (
                    <>
                      <button
                        onClick={() => handleEditClick(book)}
                        className="flex-1 py-2 bg-muted hover:bg-muted-foreground/10 text-foreground font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1"
                      >
                        <Edit size={12} /> Edit
                      </button>
                      <button
                        onClick={() => handleAddCopies(book)}
                        className="py-2 px-3 border border-border hover:bg-muted rounded-xl text-xs text-muted-foreground hover:text-foreground transition-all"
                        title="Add inventory physical copies"
                      >
                        + Copy
                      </button>
                      <button
                        onClick={() => handleDeleteBook(book._id)}
                        className="py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold rounded-xl text-xs transition-colors"
                        title="Delete catalogue entry"
                      >
                        <Trash size={12} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setReadingBook(book);
                          setReaderPage(1);
                        }}
                        className="flex-1 py-2 bg-muted hover:bg-muted-foreground/10 text-foreground font-bold rounded-xl text-xs transition-colors"
                      >
                        Read Sample
                      </button>
                      <button
                        disabled={book.availableCount === 0}
                        onClick={() => handleReserveBook(book._id)}
                        className="flex-1 py-2 bg-primary hover:bg-primary/95 text-primary-foreground font-bold rounded-xl text-xs transition-all disabled:opacity-50"
                      >
                        Reserve Hold
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 pt-6">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="px-4 py-2 border border-border rounded-xl text-xs font-semibold hover:bg-card disabled:opacity-40 transition-colors"
          >
            Prev
          </button>
          <span className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
            className="px-4 py-2 border border-border rounded-xl text-xs font-semibold hover:bg-card disabled:opacity-40 transition-colors"
          >
            Next
          </button>
        </div>
      )}

      {/* BULK ADD BOOKS WIZARD MODAL */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-5xl h-[85vh] flex flex-col justify-between overflow-hidden shadow-2xl animate-scaleUp">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-border flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="text-indigo-600" size={24} />
                <div>
                  <h2 className="text-lg font-bold font-display text-foreground">Bulk Book Import Wizard</h2>
                  <p className="text-xs text-muted-foreground">Add multiple books directly by copying and pasting CSV rows.</p>
                </div>
              </div>
              <button
                onClick={() => setShowBulkModal(false)}
                className="p-1.5 bg-muted/60 border border-border rounded-lg text-muted-foreground hover:text-foreground transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body Work Area */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
              
              {/* CSV input side */}
              <div className="flex flex-col space-y-4 h-full">
                <div className="flex justify-between items-center shrink-0">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Info size={14} className="text-indigo-500" /> CSV Text Input
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="px-2.5 py-1 text-[11px] border border-border rounded-lg text-muted-foreground hover:text-foreground transition-all"
                    >
                      Download Template
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="px-2.5 py-1 text-[11px] bg-indigo-500/10 text-indigo-600 hover:bg-indigo-500/20 rounded-lg transition-all font-semibold"
                    >
                      Load Sample Data
                    </button>
                  </div>
                </div>

                {/* Drag and Drop File Upload Area */}
                <div className="border-2 border-dashed border-border rounded-2xl p-5 text-center bg-muted/5 hover:bg-muted/10 transition-colors relative cursor-pointer group shrink-0">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center gap-2 text-xs">
                    <Upload className="text-indigo-600 group-hover:scale-110 transition-transform" size={24} />
                    <span className="font-semibold text-foreground">Upload CSV File</span>
                    <span className="text-[10px] text-muted-foreground">Drag & drop or click to browse (.csv format)</span>
                  </div>
                </div>

                <textarea
                  placeholder="Or paste CSV rows here..."
                  className="flex-1 w-full bg-muted/20 border border-border rounded-2xl p-4 font-mono text-xs focus:outline-none focus:border-indigo-500 text-foreground resize-none leading-relaxed"
                  value={bulkCSVText}
                  onChange={(e) => {
                    setBulkCSVText(e.target.value);
                    handleCSVParse(e.target.value);
                  }}
                />
              </div>

              {/* Live validation preview side */}
              <div className="flex flex-col space-y-4 h-full min-h-0">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block shrink-0">
                  Live Parse Preview ({bulkBooks.length} items parsed)
                </span>
                
                {/* Parse table container */}
                <div className="flex-1 border border-border rounded-2xl bg-muted/5 overflow-hidden flex flex-col justify-between min-h-0">
                  {bulkBooks.length === 0 ? (
                    <div className="m-auto text-center p-8 text-xs text-muted-foreground flex flex-col items-center gap-2">
                      <Upload className="text-muted-foreground/30 animate-bounce" size={28} />
                      <span>Copy/paste CSV or load sample data on the left to preview validation status.</span>
                    </div>
                  ) : (
                    <div className="overflow-y-auto max-h-[300px] divide-y divide-border">
                      <table className="w-full text-left text-xs whitespace-nowrap">
                        <thead className="bg-muted/30 sticky top-0 font-bold border-b border-border text-muted-foreground">
                          <tr>
                            <th className="p-3">Title</th>
                            <th className="p-3">ISBN</th>
                            <th className="p-3">Code</th>
                            <th className="p-3">Copies</th>
                            <th className="p-3 text-right">Validation</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border text-foreground">
                          {bulkBooks.map((b, idx) => {
                            const isValid = b.title && b.isbn && b.bookCode;
                            return (
                              <tr key={idx} className="hover:bg-muted/10">
                                <td className="p-3 font-semibold truncate max-w-[120px]" title={b.title}>{b.title || <span className="text-rose-500 italic">Missing Title</span>}</td>
                                <td className="p-3 font-mono">{b.isbn || <span className="text-rose-500 italic">Missing</span>}</td>
                                <td className="p-3 font-mono text-primary font-bold">{b.bookCode || <span className="text-rose-500 italic">Missing</span>}</td>
                                <td className="p-3 font-semibold">{b.quantity}</td>
                                <td className="p-3 text-right">
                                  {isValid ? (
                                    <span className="inline-flex text-emerald-500 items-center gap-1 font-semibold text-[10px]">
                                      <CheckCircle size={12} /> Valid
                                    </span>
                                  ) : (
                                    <span className="inline-flex text-rose-500 items-center gap-1 font-semibold text-[10px]">
                                      <AlertCircle size={12} /> Error
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Bulk error feedback list */}
                  {bulkErrors.length > 0 && (
                    <div className="p-4 bg-rose-500/10 border-t border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs overflow-y-auto max-h-32 space-y-1">
                      <span className="font-bold flex items-center gap-1"><AlertCircle size={14} /> Import Conflicts & Issues:</span>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {bulkErrors.map((err, idx) => <li key={idx}>{err}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Actions Footer */}
            <div className="p-6 border-t border-border bg-muted/10 shrink-0 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2.5 border border-border rounded-xl text-xs font-semibold hover:bg-muted text-foreground transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkUploading || bulkBooks.length === 0 || bulkBooks.some(b => !b.title || !b.isbn || !b.bookCode)}
                onClick={handleBulkSubmit}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold hover-scale transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {bulkUploading ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
                Process Bulk Upload
              </button>
            </div>

          </div>
        </div>
      )}

      {/* SINGLE BOOK ADD/EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 shadow-2xl relative animate-scaleUp">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 p-1.5 bg-muted border border-border rounded-lg text-muted-foreground hover:text-foreground transition-all"
            >
              <X size={16} />
            </button>
            <h2 className="text-xl font-bold font-display text-foreground mb-6">
              {editingBook ? 'Edit Book Catalogue Entry' : 'Register New Book Title'}
            </h2>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Book Title</label>
                  <input
                    type="text"
                    name="title"
                    required
                    placeholder="The Catcher in the Rye"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.title}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">ISBN (Standard International Book Number)</label>
                  <input
                    type="text"
                    name="isbn"
                    required
                    placeholder="9780316769174"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.isbn}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Book Code (Librarian Inventory Code)</label>
                  <input
                    type="text"
                    name="bookCode"
                    required
                    placeholder="BK-RYE-01"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.bookCode}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Authors (Comma separated)</label>
                  <input
                    type="text"
                    name="authors"
                    required
                    placeholder="J.D. Salinger, Another Author"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.authors}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Publishers</label>
                  <input
                    type="text"
                    name="publishers"
                    required
                    placeholder="Little, Brown and Company"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.publishers}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Categories (Comma separated)</label>
                  <input
                    type="text"
                    name="categories"
                    required
                    placeholder="Fiction, Classic"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.categories}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Language</label>
                  <input
                    type="text"
                    name="language"
                    required
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.language}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Edition</label>
                  <input
                    type="text"
                    name="edition"
                    required
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.edition}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Volume</label>
                  <input
                    type="text"
                    name="volume"
                    required
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.volume}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Keywords (Comma separated)</label>
                  <input
                    type="text"
                    name="keywords"
                    placeholder="rye, catcher, classic"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                    value={formData.keywords}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Book Source</label>
                  <select
                    name="bookSource"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm text-foreground"
                    value={formData.bookSource}
                    onChange={handleInputChange}
                  >
                    <option value="Purchased">Purchased</option>
                    <option value="Donated">Donated</option>
                    <option value="Exchange">Exchange</option>
                  </select>
                </div>

                {!editingBook && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-muted-foreground">Initial Copy Quantity</label>
                    <input
                      type="number"
                      name="quantity"
                      min={1}
                      className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary text-foreground"
                      value={formData.quantity}
                      onChange={handleInputChange}
                    />
                  </div>
                )}
              </div>

              {/* Physical Location block */}
              <div className="border-t border-border pt-4 mt-2">
                <span className="text-xs font-bold text-muted-foreground block mb-3">Physical Rack Layout Location</span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-muted-foreground">Floor</label>
                    <input
                      type="text"
                      name="floor"
                      placeholder="1"
                      className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      value={formData.floor}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-muted-foreground">Section</label>
                    <input
                      type="text"
                      name="section"
                      placeholder="A"
                      className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      value={formData.section}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-muted-foreground">Rack</label>
                    <input
                      type="text"
                      name="rack"
                      placeholder="3"
                      className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      value={formData.rack}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-muted-foreground">Shelf</label>
                    <input
                      type="text"
                      name="shelf"
                      placeholder="2"
                      className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      value={formData.shelf}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-border rounded-xl text-xs font-semibold hover:bg-muted text-foreground transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl text-xs hover-scale shadow-sm shadow-primary/25"
                >
                  {editingBook ? 'Update Catalogue' : 'Register Title'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAMPLE E-READER MODAL */}
      {readingBook && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl h-[85vh] flex flex-col justify-between overflow-hidden shadow-2xl relative text-white animate-scaleUp">
            
            {/* Reader Header */}
            <div className="p-6 border-b border-slate-800 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <BookOpen className="text-primary" size={24} />
                <div>
                  <h3 className="text-lg font-bold font-display">{readingBook.title}</h3>
                  <span className="text-xs text-slate-400">patron digital sample e-reader</span>
                </div>
              </div>
              <button
                onClick={() => setReadingBook(null)}
                className="p-1.5 bg-slate-800 border border-slate-700 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* Book Reader container layout */}
            <div className="flex-1 flex overflow-hidden min-h-0">
              
              {/* Sidebar Outline */}
              <div className="w-64 border-r border-slate-800 p-4 bg-slate-950/40 hidden md:block overflow-y-auto">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Table of Contents</h4>
                <div className="space-y-1.5 text-xs">
                  <button
                    onClick={() => setReaderPage(1)}
                    className={`w-full text-left px-3 py-2 rounded-lg font-semibold transition-all ${
                      readerPage === 1 ? 'bg-primary text-primary-foreground' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    1. Introduction & Overview
                  </button>
                  <button
                    onClick={() => setReaderPage(2)}
                    className={`w-full text-left px-3 py-2 rounded-lg font-semibold transition-all ${
                      readerPage === 2 ? 'bg-primary text-primary-foreground' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    2. Core Concepts & Architecture
                  </button>
                  <button
                    onClick={() => setReaderPage(3)}
                    className={`w-full text-left px-3 py-2 rounded-lg font-semibold transition-all ${
                      readerPage === 3 ? 'bg-primary text-primary-foreground' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    3. Summary & Best Practices
                  </button>
                </div>
              </div>

              {/* Main Reading Page Content */}
              <div className="flex-1 bg-slate-950 p-8 overflow-y-auto flex flex-col justify-between">
                <div className="max-w-2xl mx-auto space-y-6 text-slate-300 leading-relaxed font-serif text-base py-4">
                  {readerPage === 1 && (
                    <>
                      <h2 className="text-2xl font-bold text-white font-display font-sans mb-4">Chapter 1: Welcome & Overview</h2>
                      <p>
                        Welcome to the digital version of <strong>{readingBook.title}</strong>. This system provides real-time access to the introductory materials and select chapters of catalogued items to help you discover relevant materials before requesting a physical loan.
                      </p>
                      <p>
                        Libraries are the cornerstones of information access. With this ERP platform, cataloguing, supplier relationships, inventory management, and circulation analytics are integrated into a single, cohesive workflow, enabling staff and patrons to interact effortlessly.
                      </p>
                      <p className="border-l-4 border-emerald-500 pl-4 italic text-slate-400 text-sm">
                        "The only thing that you absolutely have to know, is the location of the library." – Albert Einstein
                      </p>
                    </>
                  )}

                  {readerPage === 2 && (
                    <>
                      <h2 className="text-2xl font-bold text-white font-display font-sans mb-4">Chapter 2: Core Concepts</h2>
                      <p>
                        Understanding library categorization models—such as the Dewey Decimal System or Library of Congress Classification—is key to managing resources effectively. Each item in the catalog is assigned a unique accession number mapping it to a physical location.
                      </p>
                      <p>
                        Through digitized checkouts, return cycles automatically update the availability status. Integrated hold lists ensure high-demand materials are reserved fairly, preventing inventory bottlenecks.
                      </p>
                    </>
                  )}

                  {readerPage === 3 && (
                    <>
                      <h2 className="text-2xl font-bold text-white font-display font-sans mb-4">Chapter 3: Summary</h2>
                      <p>
                        In summary, active reading and catalog discovery drive the success of any research hub. We hope this digital sample has provided a useful insight into <strong>{readingBook.title}</strong>.
                      </p>
                      <p>
                        Please proceed to place a reservation hold on this book if you wish to collect the full physical copy from the main counter.
                      </p>
                    </>
                  )}
                </div>

                {/* Page Navigation Controls */}
                <div className="flex justify-between items-center border-t border-slate-800 pt-6 mt-8 max-w-2xl mx-auto w-full">
                  <button
                    disabled={readerPage === 1}
                    onClick={() => setReaderPage(readerPage - 1)}
                    className="px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs font-semibold rounded-xl text-white disabled:opacity-40 transition-colors"
                  >
                    Previous Page
                  </button>
                  <span className="text-xs text-slate-500">Page {readerPage} of 3</span>
                  <button
                    disabled={readerPage === 3}
                    onClick={() => setReaderPage(readerPage + 1)}
                    className="px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-semibold rounded-xl disabled:opacity-40 transition-colors"
                  >
                    Next Page
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Books;
