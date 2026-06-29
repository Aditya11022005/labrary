import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Plus, ShieldAlert, Check, RefreshCw, UserMinus, QrCode } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Members = () => {
  const { t } = useTranslation();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // QR Code viewer state
  const [viewingMember, setViewingMember] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: 'memberPassword123',
    phone: '',
    role: 'member',
    borrowLimit: 5,
  });

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/members');
      if (data.success) {
        setMembers(data.data);
      }
    } catch (err) {
      toast.error('Failed to load library members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/members', formData);
      if (data.success) {
        toast.success(`Member registered! Membership ID: ${data.data.membershipId}`);
        setShowModal(false);
        fetchMembers();
        // Reset form
        setFormData({
          name: '',
          email: '',
          password: 'memberPassword123',
          phone: '',
          role: 'member',
          borrowLimit: 5,
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to register member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const { data } = await api.put(`/members/${id}/status`, { status: nextStatus });
      if (data.success) {
        toast.success(`Member status changed to ${nextStatus}`);
        fetchMembers();
      }
    } catch (err) {
      toast.error('Failed to change status');
    }
  };

  const handleDeleteMember = async (id) => {
    if (!window.confirm('Are you sure you want to delete this member? All borrows must be returned first.')) return;
    try {
      const { data } = await api.delete(`/members/${id}`);
      if (data.success) {
        toast.success(data.message);
        fetchMembers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete member (active checkouts/unpaid fines exist)');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">{t('members')}</h1>
          <p className="text-sm text-muted-foreground mt-1">Register library accounts, toggle access, and issue digital passes.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-4 py-2.5 rounded-xl text-xs hover-scale shadow-sm shadow-primary/20"
        >
          <Plus size={16} /> Register Member
        </button>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border border-border h-48 rounded-2xl"></div>
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <Users size={40} className="mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No library accounts registered yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {members.map((m) => (
            <div key={m._id} className="bg-card border border-border rounded-2xl p-5 flex flex-col justify-between hover-lift">
              <div>
                {/* Header */}
                <div className="flex justify-between items-start gap-2 mb-3">
                  <div>
                    <h3 className="font-bold text-base text-foreground leading-tight">{m.name}</h3>
                    <span className="text-[10px] text-muted-foreground font-semibold uppercase">{m.role}</span>
                  </div>
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    m.status === 'active' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300'
                  }`}>
                    {m.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-muted-foreground mb-4">
                  <div className="flex justify-between">
                    <span>Membership ID:</span>
                    <span className="font-mono font-bold text-foreground">{m.membershipId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Email:</span>
                    <span className="text-foreground">{m.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Phone:</span>
                    <span className="text-foreground">{m.phone || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Borrow Limit:</span>
                    <span className="font-semibold text-foreground">{m.borrowLimit} books</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-border flex justify-between gap-2">
                <button
                  onClick={() => setViewingMember(m)}
                  className="p-1.5 bg-muted hover:bg-muted-foreground/10 text-foreground rounded-lg transition-colors flex items-center gap-1 text-[11px] font-bold"
                  title="Generate Digital ID Card"
                >
                  <QrCode size={13} /> Digital ID
                </button>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggleStatus(m._id, m.status)}
                    className={`p-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      m.status === 'active'
                        ? 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300'
                        : 'bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    {m.status === 'active' ? 'Suspend' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleDeleteMember(m._id)}
                    className="p-1.5 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-lg transition-colors"
                  >
                    <UserMinus size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Member Registration Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-md p-6 shadow-2xl relative">
            <h2 className="text-lg font-bold font-display mb-4">Register Library Membership</h2>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Full Name</label>
                <input
                  type="text"
                  required
                  name="name"
                  className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                  value={formData.name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Email Address</label>
                <input
                  type="email"
                  required
                  name="email"
                  className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                  value={formData.email}
                  onChange={handleInputChange}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Initial Password</label>
                  <input
                    type="password"
                    required
                    name="password"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                    value={formData.password}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Phone Number</label>
                  <input
                    type="text"
                    name="phone"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                    value={formData.phone}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Role</label>
                  <select
                    name="role"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                    value={formData.role}
                    onChange={handleInputChange}
                  >
                    <option value="member">Library Member</option>
                    <option value="staff">Library Staff</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-muted-foreground">Borrow Limit (Books)</label>
                  <input
                    type="number"
                    min="1"
                    name="borrowLimit"
                    className="w-full bg-muted/20 border border-border rounded-xl px-4 py-2.5 text-sm"
                    value={formData.borrowLimit}
                    onChange={handleInputChange}
                  />
                </div>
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
                  {submitting ? <Loader2 className="animate-spin" size={14} /> : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital ID Pass Card Modal */}
      {viewingMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-sm p-6 shadow-2xl relative overflow-hidden">
            {/* Hologram aesthetic stripes */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="border-2 border-dashed border-border rounded-2xl p-5 bg-card/60 backdrop-blur text-center">
              <span className="text-[9px] uppercase font-bold text-primary tracking-widest block mb-1">Enterprise Digital Pass</span>
              <h2 className="text-lg font-extrabold font-display leading-tight">{viewingMember.name}</h2>
              <span className="text-[10px] text-muted-foreground uppercase font-bold mt-0.5 block">{viewingMember.role}</span>

              {/* Mock QR Canvas container */}
              <div className="my-6 flex justify-center">
                <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center">
                  {/* CSS Barcode lines simulation */}
                  <div className="w-40 h-16 flex items-stretch gap-1 overflow-hidden select-none mb-1">
                    {[1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 2, 1, 4, 2, 1].map((width, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-900 h-full"
                        style={{ width: `${width * 2}px` }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono tracking-widest mt-1">{viewingMember.membershipId}</span>
                </div>
              </div>

              <div className="space-y-1 text-xs text-muted-foreground text-left border-t border-border pt-4">
                <p>Email: <span className="text-foreground font-semibold">{viewingMember.email}</span></p>
                <p>Phone: <span className="text-foreground font-semibold">{viewingMember.phone || '-'}</span></p>
                <p>Verify Status: <span className="text-emerald-500 font-bold">Verified ERP Pass</span></p>
              </div>
            </div>

            <button
              onClick={() => setViewingMember(null)}
              className="w-full bg-muted hover:bg-muted-foreground/10 text-foreground font-semibold rounded-xl py-2.5 text-xs mt-5 transition-colors"
            >
              Close Pass
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Members;
