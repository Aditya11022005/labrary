import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings as SettingsIcon, Save, Download, Upload, ShieldCheck, Mail, Cloud, ShieldAlert, Loader2 } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Settings = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [backupFile, setBackupFile] = useState(null);

  const [formData, setFormData] = useState({
    libraryName: 'Labrary ERP',
    libraryPhone: '',
    libraryAddress: '',
    libraryEmail: '',
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPass: '',
    smtpSecure: false,
    cloudinaryCloudName: '',
    cloudinaryApiKey: '',
    cloudinaryApiSecret: '',
    fineAmountPerDay: 5,
    gracePeriodDays: 3,
    maxBooksIssuedLimit: 5,
  });

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      if (data.success && data.data) {
        const s = data.data;
        setFormData({
          libraryName: s.libraryName || 'Labrary ERP',
          libraryPhone: s.libraryPhone || '',
          libraryAddress: s.libraryAddress || '',
          libraryEmail: s.libraryEmail || '',
          smtpHost: s.smtpCredentials?.host || '',
          smtpPort: s.smtpCredentials?.port || 587,
          smtpUser: s.smtpCredentials?.user || '',
          smtpPass: s.smtpCredentials?.pass || '',
          smtpSecure: s.smtpCredentials?.secure || false,
          cloudinaryCloudName: s.cloudinaryCredentials?.cloudName || '',
          cloudinaryApiKey: s.cloudinaryCredentials?.apiKey || '',
          cloudinaryApiSecret: s.cloudinaryCredentials?.apiSecret || '',
          fineAmountPerDay: s.fineRules?.fineAmountPerDay || 5,
          gracePeriodDays: s.fineRules?.gracePeriodDays || 3,
          maxBooksIssuedLimit: s.fineRules?.maxBooksIssuedLimit || 5,
        });
      }
    } catch (err) {
      toast.error('Failed to load settings from server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        libraryName: formData.libraryName,
        libraryPhone: formData.libraryPhone,
        libraryAddress: formData.libraryAddress,
        libraryEmail: formData.libraryEmail,
        smtpCredentials: {
          host: formData.smtpHost,
          port: Number(formData.smtpPort),
          user: formData.smtpUser,
          pass: formData.smtpPass,
          secure: formData.smtpSecure,
        },
        cloudinaryCredentials: {
          cloudName: formData.cloudinaryCloudName,
          apiKey: formData.cloudinaryApiKey,
          apiSecret: formData.cloudinaryApiSecret,
        },
        fineRules: {
          fineAmountPerDay: Number(formData.fineAmountPerDay),
          gracePeriodDays: Number(formData.gracePeriodDays),
          maxBooksIssuedLimit: Number(formData.maxBooksIssuedLimit),
        },
      };

      const { data } = await api.put('/settings', payload);
      if (data.success) {
        toast.success('Library configurations updated successfully!');
        fetchSettings();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update configurations');
    } finally {
      setSaving(false);
    }
  };

  const handleBackup = async () => {
    try {
      const { data } = await api.post('/settings/backup');
      if (data.success) {
        // Trigger file download
        const jsonStr = JSON.stringify(data.backup, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `labrary_db_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        toast.success('Database backup compiled and downloaded successfully!');
      }
    } catch (err) {
      toast.error('Failed to compile database backup file');
    }
  };

  const handleRestore = async (e) => {
    e.preventDefault();
    if (!backupFile) {
      toast.error('Please select a valid backup JSON file');
      return;
    }

    if (!window.confirm('WARNING: Restoring the database will overwrite all current catalog titles, circulation loans, fines, and users. Proceed?')) return;

    setRestoring(true);
    const fd = new FormData();
    fd.append('backup', backupFile);

    try {
      const { data } = await api.post('/settings/restore', fd, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (data.success) {
        toast.success('Database restored successfully! Re-logging in...');
        localStorage.clear();
        setTimeout(() => {
          window.location.href = '/login';
        }, 1500);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to restore database');
    } finally {
      setRestoring(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-muted rounded-md w-1/4"></div>
        <div className="h-64 bg-muted rounded-2xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">{t('settings')}</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure library policy parameters, SMTP email nodes, and database backup controls.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Core configs form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleFormSubmit} className="space-y-6">
            {/* Library Meta */}
            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4">
              <h2 className="text-sm font-bold border-b border-border pb-1.5 flex items-center gap-2">
                <SettingsIcon size={16} className="text-primary" /> Library Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Library Name</label>
                  <input
                    type="text"
                    required
                    name="libraryName"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.libraryName}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Library Email Address</label>
                  <input
                    type="email"
                    required
                    name="libraryEmail"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.libraryEmail}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Contact Phone</label>
                  <input
                    type="text"
                    name="libraryPhone"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.libraryPhone}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Address</label>
                  <input
                    type="text"
                    name="libraryAddress"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.libraryAddress}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>

            {/* Fines & Policy rules */}
            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4">
              <h2 className="text-sm font-bold border-b border-border pb-1.5 flex items-center gap-2">
                <ShieldAlert size={16} className="text-rose-500" /> Lending Policies & Fines
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Fine Per Day (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    name="fineAmountPerDay"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm font-bold"
                    value={formData.fineAmountPerDay}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Grace Period (Days)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    name="gracePeriodDays"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm font-bold"
                    value={formData.gracePeriodDays}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Max Borrow Limit (Books)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    name="maxBooksIssuedLimit"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm font-bold"
                    value={formData.maxBooksIssuedLimit}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>

            {/* SMTP config */}
            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4">
              <h2 className="text-sm font-bold border-b border-border pb-1.5 flex items-center gap-2">
                <Mail size={16} className="text-blue-500" /> SMTP Email Server Config
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">SMTP Host</label>
                  <input
                    type="text"
                    name="smtpHost"
                    placeholder="smtp.mailtrap.io"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.smtpHost}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Port</label>
                  <input
                    type="number"
                    name="smtpPort"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.smtpPort}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">SMTP Username</label>
                  <input
                    type="text"
                    name="smtpUser"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.smtpUser}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">SMTP Password</label>
                  <input
                    type="password"
                    name="smtpPass"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.smtpPass}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="flex items-center gap-2 select-none self-end pb-3 pl-2">
                  <input
                    type="checkbox"
                    id="smtpSecure"
                    name="smtpSecure"
                    className="rounded border-border bg-muted text-primary w-4 h-4 cursor-pointer"
                    checked={formData.smtpSecure}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="smtpSecure" className="text-xs font-bold text-muted-foreground cursor-pointer">
                    Enable SSL/TLS (Secure)
                  </label>
                </div>
              </div>
            </div>

            {/* Cloudinary config */}
            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4">
              <h2 className="text-sm font-bold border-b border-border pb-1.5 flex items-center gap-2">
                <Cloud size={16} className="text-sky-500" /> Cloudinary Media storage
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">Cloud Name</label>
                  <input
                    type="text"
                    name="cloudinaryCloudName"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.cloudinaryCloudName}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">API Key</label>
                  <input
                    type="text"
                    name="cloudinaryApiKey"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.cloudinaryApiKey}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground">API Secret Key</label>
                  <input
                    type="password"
                    name="cloudinaryApiSecret"
                    className="w-full bg-muted/20 border border-border rounded-xl px-3 py-2 text-sm"
                    value={formData.cloudinaryApiSecret}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>

            {/* Save Button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover-scale disabled:opacity-60 shadow-lg shadow-primary/25"
            >
              {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              <span>Save System Settings</span>
            </button>
          </form>
        </div>

        {/* Database backup & restoration */}
        <div className="space-y-6">
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4">
            <h2 className="text-sm font-bold border-b border-border pb-1.5 flex items-center gap-2">
              <Download size={16} className="text-emerald-500" /> Export Database Backup
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Compile and download the entire active library state (books, physical copy IDs, members, logs, fines) as a portable JSON backup.
            </p>
            <button
              onClick={handleBackup}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs hover-scale flex items-center justify-center gap-2"
            >
              <Download size={14} /> Download Backup file
            </button>
          </div>

          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4">
            <h2 className="text-sm font-bold border-b border-border pb-1.5 flex items-center gap-2">
              <Upload size={16} className="text-amber-500" /> Import Database Restore
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Upload a previously compiled JSON database backup file. All current records will be overwritten.
            </p>
            <form onSubmit={handleRestore} className="space-y-4">
              <input
                type="file"
                accept=".json"
                required
                className="w-full text-xs text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary file:cursor-pointer"
                onChange={(e) => setBackupFile(e.target.files[0])}
              />
              <button
                type="submit"
                disabled={restoring}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-xl text-xs hover-scale flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {restoring ? <Loader2 className="animate-spin" size={14} /> : <Upload size={14} />}
                Upload and Restore
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
