import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Users,
  AlertTriangle,
  Clock,
  DollarSign,
  Plus,
  ArrowRightLeft,
  FileText,
  ShieldCheck,
  Bookmark,
  BookMarked
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import api from '../utils/api';
import toast from 'react-hot-toast';

const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

const Dashboard = () => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const role = user.role || 'member';

  useEffect(() => {
    const fetchDashboard = async (showLoading = true) => {
      if (showLoading) setLoading(true);
      try {
        const res = await api.get('/dashboard');
        if (res.data.success) {
          setData(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard statistics', err);
      } finally {
        if (showLoading) setLoading(false);
      }
    };

    fetchDashboard(true);

    // Auto-refresh dashboard metrics every 10 seconds for real-time feel
    const interval = setInterval(() => {
      fetchDashboard(false);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-muted rounded-md w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-muted rounded-2xl"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-muted rounded-2xl"></div>
          <div className="h-96 bg-muted rounded-2xl"></div>
        </div>
      </div>
    );
  }

  if (data?.isMember) {
    // MEMBER DASHBOARD VIEW
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">{t('dashboard')}</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your active library loans, holds and fine receipts.</p>
        </div>

        {/* Member KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-card border border-border p-6 rounded-2xl flex items-center gap-5 hover-lift">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <BookMarked size={24} />
            </div>
            <div>
              <span className="text-xs text-muted-foreground font-semibold">Active Checked Out</span>
              <h3 className="text-2xl font-bold">{data.kpis.issuedBooks}</h3>
            </div>
          </div>

          <div className="bg-card border border-border p-6 rounded-2xl flex items-center gap-5 hover-lift">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Clock size={24} />
            </div>
            <div>
              <span className="text-xs text-muted-foreground font-semibold">Hold Reservations</span>
              <h3 className="text-2xl font-bold">{data.kpis.activeReservations}</h3>
            </div>
          </div>

          <div className="bg-card border border-border p-6 rounded-2xl flex items-center gap-5 hover-lift">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Bookmark size={24} />
            </div>
            <div>
              <span className="text-xs text-muted-foreground font-semibold">Borrow History</span>
              <h3 className="text-2xl font-bold">{data.kpis.borrowedHistory}</h3>
            </div>
          </div>

          <div className="bg-card border border-border p-6 rounded-2xl flex items-center gap-5 hover-lift">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <DollarSign size={24} />
            </div>
            <div>
              <span className="text-xs text-muted-foreground font-semibold">Outstanding Fines</span>
              <h3 className="text-2xl font-bold">₹{data.kpis.outstandingFines}</h3>
            </div>
          </div>
        </div>

        {/* Recent Borrowings */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold font-display mb-4">My Recent Activity</h2>
          {data.recentBorrowings?.length === 0 ? (
            <div className="text-center py-10">
              <BookOpen size={40} className="mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">You have not borrowed any books yet.</p>
              <Link to="/books" className="text-xs text-primary font-bold hover:underline mt-2 inline-block">Search Catalog</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground uppercase font-bold">
                    <th className="pb-3">Book</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Due Date</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.recentBorrowings.map((b) => (
                    <tr key={b._id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 font-semibold text-foreground">{b.book?.title || 'Unknown Book'}</td>
                      <td className="py-3 text-muted-foreground">{b.type}</td>
                      <td className="py-3 text-muted-foreground">{b.dueDate ? new Date(b.dueDate).toDateString() : 'N/A'}</td>
                      <td className="py-3">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          b.status === 'Issued' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                          b.status === 'Returned' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' :
                          b.status === 'Overdue' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300' :
                          'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                        }`}>
                          {t(`status.${b.status}`)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // LIBRARIAN / STAFF DASHBOARD VIEW
  const categoryData = data.charts?.categoryDistribution?.map((item) => ({
    name: item._id || 'General',
    value: item.count,
  })) || [];

  // Group monthly circulation chart data
  const chartMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const circulationData = [];
  
  if (data.charts?.monthlyCirculation) {
    const monthsMap = {};
    
    data.charts.monthlyCirculation.forEach((item) => {
      const monthName = chartMonths[item._id.month - 1];
      const year = item._id.year;
      const key = `${monthName} ${year}`;
      
      if (!monthsMap[key]) {
        monthsMap[key] = { name: key, Issues: 0, Returns: 0 };
      }
      
      if (item._id.type === 'Issue') {
        monthsMap[key].Issues = item.count;
      } else {
        monthsMap[key].Returns = item.count;
      }
    });

    Object.values(monthsMap).forEach((val) => circulationData.push(val));
  }

  return (
    <div className="space-y-8">
      {/* Welcome & Quick actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">{t('dashboard')}</h1>
          <p className="text-sm text-muted-foreground mt-1">Real-time indicators, stock levels and circulation metrics.</p>
        </div>

        {/* Quick actions panel */}
        <div className="flex flex-wrap gap-3">
          <Link to="/circulation?action=issue">
            <button className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-4 py-2.5 rounded-xl text-xs hover-scale shadow-sm shadow-primary/20">
              <ArrowRightLeft size={14} /> {t('issueBook')}
            </button>
          </Link>
          <Link to="/books?action=new">
            <button className="flex items-center gap-2 bg-card hover:bg-muted border border-border text-foreground font-semibold px-4 py-2.5 rounded-xl text-xs hover-scale shadow-sm">
              <Plus size={14} /> {t('addBook')}
            </button>
          </Link>
          <Link to="/reports">
            <button className="flex items-center gap-2 bg-card hover:bg-muted border border-border text-foreground font-semibold px-4 py-2.5 rounded-xl text-xs hover-scale shadow-sm">
              <FileText size={14} /> {t('reports')}
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-4">
        <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 hover-lift">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <BookOpen size={20} />
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground font-semibold block uppercase">Total Titles</span>
            <h3 className="text-lg font-bold text-foreground">{data.kpis.totalBooks}</h3>
          </div>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 hover-lift">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <ArrowRightLeft size={20} />
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground font-semibold block uppercase">Active Loans</span>
            <h3 className="text-lg font-bold text-foreground">{data.kpis.issuedBooks}</h3>
          </div>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 hover-lift">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground font-semibold block uppercase">Overdue Loans</span>
            <h3 className="text-lg font-bold text-rose-500">{data.kpis.overdueBooks}</h3>
          </div>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 hover-lift">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground font-semibold block uppercase">Active Members</span>
            <h3 className="text-lg font-bold text-foreground">{data.kpis.activeMembers}</h3>
          </div>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 hover-lift">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <DollarSign size={20} />
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground font-semibold block uppercase">Unpaid Fines</span>
            <h3 className="text-lg font-bold text-foreground">₹{data.kpis.unpaidFines}</h3>
          </div>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 hover-lift">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
            <DollarSign size={20} className="text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground font-semibold block uppercase">Sales Revenue</span>
            <h3 className="text-lg font-bold text-indigo-600 dark:text-indigo-400">₹{data.kpis.totalSales || 0}</h3>
          </div>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 hover-lift">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
            <FileText size={20} />
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground font-semibold block uppercase">Active Quotes</span>
            <h3 className="text-lg font-bold text-foreground">{data.kpis.activeQuotes || 0}</h3>
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Circulation History */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-lg font-bold font-display">Circulation Activity</h2>
            <span className="text-xs text-muted-foreground">Monthly distribution of issued and returned volumes.</span>
          </div>
          <div className="h-72 w-full">
            {circulationData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No circulation history logged.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={circulationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIssues" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorReturns" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }} />
                  <Legend />
                  <Area type="monotone" dataKey="Issues" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorIssues)" />
                  <Area type="monotone" dataKey="Returns" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorReturns)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-card border border-border rounded-2xl p-6 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-lg font-bold font-display">Popular Categories</h2>
            <span className="text-xs text-muted-foreground">Distribution of books by primary classification.</span>
          </div>
          <div className="h-72 w-full flex flex-col justify-center items-center">
            {categoryData.length === 0 ? (
              <div className="text-sm text-muted-foreground">No catalog books logged yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="80%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Lists Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Checkouts list */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-md font-bold font-display flex items-center gap-2">
              <Clock className="text-rose-500" size={18} /> {t('overdueLoans')}
            </h2>
          </div>
          {data.overdueList?.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">No overdue books at this time.</div>
          ) : (
            <div className="space-y-3">
              {data.overdueList.map((loan) => (
                <div key={loan._id} className="flex justify-between items-center p-3 rounded-xl border border-border bg-muted/20">
                  <div>
                    <h4 className="text-sm font-bold">{loan.book?.title}</h4>
                    <p className="text-xs text-muted-foreground">Member: {loan.member?.name} ({loan.member?.membershipId})</p>
                  </div>
                  <span className="text-xs font-bold text-rose-500">
                    Due: {new Date(loan.dueDate).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Books list */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-md font-bold font-display flex items-center gap-2">
              <AlertTriangle className="text-amber-500" size={18} /> {t('lowStockAlerts')}
            </h2>
          </div>
          {data.lowStockBooks?.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">All catalog titles have adequate stock.</div>
          ) : (
            <div className="space-y-3">
              {data.lowStockBooks.map((book) => (
                <div key={book._id} className="flex justify-between items-center p-3 rounded-xl border border-border bg-muted/20">
                  <div>
                    <h4 className="text-sm font-bold">{book.title}</h4>
                    <p className="text-xs text-muted-foreground">Code: {book.bookCode}</p>
                  </div>
                  <span className="text-xs font-bold text-amber-500">
                    Qty: {book.availableCount} / {book.quantity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* System Audit Trails */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-bold font-display flex items-center gap-2 mb-4">
          <ShieldCheck className="text-emerald-500" size={18} /> {t('recentActivities')}
        </h2>
        <div className="space-y-3">
          {data.recentActivities?.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground">No recent audit trails.</div>
          ) : (
            data.recentActivities.map((log) => (
              <div key={log._id} className="flex justify-between items-center text-xs p-3 rounded-xl border border-border bg-muted/10">
                <div>
                  <span className="font-bold text-primary mr-2 uppercase">[{log.action}]</span>
                  <span className="text-foreground">{log.description}</span>
                </div>
                <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleTimeString()}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
