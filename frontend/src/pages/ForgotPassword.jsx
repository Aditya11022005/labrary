import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Mail, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';

const ForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/forgot-password', data);
      if (response.data.success) {
        setSuccess(true);
        toast.success('Reset link sent to your email.');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10">
        <div className="mb-6">
          <Link to="/login" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors">
            <ArrowLeft size={14} /> Back to Log In
          </Link>
        </div>

        {!success ? (
          <>
            <div className="mb-8">
              <h1 className="text-2xl font-bold font-display tracking-tight text-white">Reset Password</h1>
              <p className="text-xs text-slate-400 mt-1">
                Enter your email address and we'll send you a recovery link to reset your account credentials.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type="email"
                    placeholder="name@library.com"
                    className={`w-full bg-slate-950/60 border ${
                      errors.email ? 'border-destructive' : 'border-slate-800'
                    } rounded-xl py-3 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-primary transition-colors`}
                    {...register('email', { required: 'Email address is required' })}
                  />
                </div>
                {errors.email && <span className="text-[10px] text-destructive font-semibold">{errors.email.message}</span>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover-scale disabled:opacity-60 shadow-lg shadow-primary/25 mt-4"
              >
                {loading ? <Loader2 className="animate-spin" size={18} /> : 'Send Reset Link'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Check Your Inbox</h2>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              If an account exists with that email address, we've sent instructions on how to reset your password.
            </p>
            <Link to="/login">
              <button className="bg-slate-850 hover:bg-slate-800 border border-slate-700 text-white font-semibold rounded-xl py-2.5 px-6 text-sm hover-scale mt-6">
                Return to Login
              </button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
