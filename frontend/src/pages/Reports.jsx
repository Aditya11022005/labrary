import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, Download, TrendingUp, BarChart2, DollarSign, Award, BookOpen } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Reports = () => {
  const { t } = useTranslation();
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const sRes = await api.get('/reports/summary');
        const aRes = await api.get('/reports/circulation-analytics');
        if (sRes.data.success && aRes.data.success) {
          setSummary(sRes.data.data);
          setAnalytics(aRes.data.data);
        }
      } catch (err) {
        toast.error('Failed to aggregate library analytics reports');
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const handleExport = async (type) => {
    try {
      const { data } = await api.get(`/reports/export/${type}`);
      if (data.success) {
        // Convert JSON to text blob and trigger browser download
        const jsonStr = JSON.stringify(data.data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `labrary_export_${type}_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        toast.success(`Exported ${type} records successfully!`);
      }
    } catch (err) {
      toast.error('Failed to export dataset');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-muted rounded-md w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-muted rounded-2xl"></div>
          <div className="h-32 bg-muted rounded-2xl"></div>
          <div className="h-32 bg-muted rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">{t('reports')}</h1>
          <p className="text-sm text-muted-foreground mt-1">Export raw inventory data, circulation lists, and fine ledgers.</p>
        </div>
      </div>

      {/* Export Panel Card */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="text-md font-bold font-display flex items-center gap-2 mb-4">
          <FileText className="text-primary" size={18} /> Export ERP Datasets (JSON)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => handleExport('books')}
            className="flex items-center justify-between p-4 rounded-xl border border-border hover:bg-muted transition-colors text-left"
          >
            <div>
              <h4 className="text-sm font-bold">Catalogued Books</h4>
              <p className="text-xs text-muted-foreground mt-0.5">Title records, locations, and codes.</p>
            </div>
            <Download size={16} className="text-muted-foreground" />
          </button>

          <button
            onClick={() => handleExport('inventory')}
            className="flex items-center justify-between p-4 rounded-xl border border-border hover:bg-muted transition-colors text-left"
          >
            <div>
              <h4 className="text-sm font-bold">Physical Copies</h4>
              <p className="text-xs text-muted-foreground mt-0.5">Individual accession IDs & conditions.</p>
            </div>
            <Download size={16} className="text-muted-foreground" />
          </button>

          <button
            onClick={() => handleExport('fines')}
            className="flex items-center justify-between p-4 rounded-xl border border-border hover:bg-muted transition-colors text-left"
          >
            <div>
              <h4 className="text-sm font-bold">Fines Ledger</h4>
              <p className="text-xs text-muted-foreground mt-0.5">Overdue checkouts & payment status.</p>
            </div>
            <Download size={16} className="text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Statistical Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {/* Circulation */}
        <div className="bg-card border border-border p-5 rounded-2xl flex flex-col justify-between hover-lift">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
              <TrendingUp size={20} />
            </div>
            <span className="text-xs text-muted-foreground font-semibold">Circulation Rate</span>
          </div>
          <div>
            <h3 className="text-xl font-bold">
              {summary?.books?.issuedCopies || 0} / {summary?.books?.totalCopies || 0}
            </h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {summary?.books?.totalTitles || 0} unique titles catalogued
            </p>
          </div>
        </div>

        {/* Fines */}
        <div className="bg-card border border-border p-5 rounded-2xl flex flex-col justify-between hover-lift">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <DollarSign size={20} />
            </div>
            <span className="text-xs text-muted-foreground font-semibold">Revenue Collected</span>
          </div>
          <div>
            <h3 className="text-xl font-bold">₹{summary?.finance?.finesCollected || 0}</h3>
            <p className="text-[10px] text-rose-500 font-bold mt-0.5">
              ₹{summary?.finance?.finesPending || 0} unpaid outstanding
            </p>
          </div>
        </div>

        {/* Overdue */}
        <div className="bg-card border border-border p-5 rounded-2xl flex flex-col justify-between hover-lift">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <BarChart2 size={20} />
            </div>
            <span className="text-xs text-muted-foreground font-semibold">Overdue Loans</span>
          </div>
          <div>
            <h3 className="text-xl font-bold">{summary?.books?.overdueCopies || 0}</h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {summary?.books?.lostCopies || 0} lost | {summary?.books?.damagedCopies || 0} damaged
            </p>
          </div>
        </div>

        {/* Members */}
        <div className="bg-card border border-border p-5 rounded-2xl flex flex-col justify-between hover-lift">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <Award size={20} />
            </div>
            <span className="text-xs text-muted-foreground font-semibold">Registered Members</span>
          </div>
          <div>
            <h3 className="text-xl font-bold">{summary?.members?.totalMembers || 0}</h3>
            <p className="text-[10px] text-emerald-500 font-bold mt-0.5">
              {summary?.members?.activeMembers || 0} active members
            </p>
          </div>
        </div>

        {/* Procurement Spend */}
        <div className="bg-card border border-border p-5 rounded-2xl flex flex-col justify-between hover-lift">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 text-pink-500 flex items-center justify-center shrink-0">
              <FileText size={20} />
            </div>
            <span className="text-xs text-muted-foreground font-semibold">Procurement Spend</span>
          </div>
          <div>
            <h3 className="text-xl font-bold">₹{summary?.finance?.totalSpentOnProcurement || 0}</h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              invested in books supply
            </p>
          </div>
        </div>
      </div>

      {/* Book Leaderboards lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most borrowed */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold font-display flex items-center gap-2 mb-4">
            <Award className="text-amber-500" size={18} /> Most Borrowed Titles
          </h2>
          {analytics?.mostBorrowed?.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">No borrowed data records yet.</div>
          ) : (
            <div className="space-y-3">
              {analytics?.mostBorrowed?.map((item, idx) => (
                <div key={item._id} className="flex justify-between items-center p-3 rounded-xl border border-border bg-muted/20">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-4">#{idx + 1}</span>
                    <div>
                      <h4 className="text-sm font-bold">{item.bookDetails?.title || 'Unknown Title'}</h4>
                      <p className="text-xs text-muted-foreground">Code: {item.bookDetails?.bookCode}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-primary/10 text-primary px-2.5 py-1 rounded-lg">
                    {item.count} borrows
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Least borrowed */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold font-display flex items-center gap-2 mb-4">
            <BookOpen className="text-blue-500" size={18} /> Low Circulation Titles
          </h2>
          {analytics?.leastBorrowed?.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">All titles have active circulation.</div>
          ) : (
            <div className="space-y-3">
              {analytics?.leastBorrowed?.map((item, idx) => (
                <div key={item._id} className="flex justify-between items-center p-3 rounded-xl border border-border bg-muted/20">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-4">#{idx + 1}</span>
                    <div>
                      <h4 className="text-sm font-bold">{item.bookDetails?.title || 'Unknown Title'}</h4>
                      <p className="text-xs text-muted-foreground">Code: {item.bookDetails?.bookCode}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-slate-100 dark:bg-slate-800 text-foreground px-2.5 py-1 rounded-lg">
                    {item.count} borrows
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;
