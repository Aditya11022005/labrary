import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Lock, Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const password = watch('password');

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const response = await api.put(`/auth/reset-password/${token}`, { password: data.password });
      if (response.data.success) {
        setSuccess(true);
        toast.success('Password reset successfully!');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Token has expired or is invalid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10">
        {!success ? (
          <>
            <div className="mb-8">
              <h1 className="text-2xl font-bold font-display tracking-tight text-white">Create New Password</h1>
              <p className="text-xs text-slate-400 mt-1">
                Enter your new password below. Ensure it is at least 6 characters long and secure.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className={`w-full bg-slate-950/60 border ${
                      errors.password ? 'border-destructive' : 'border-slate-800'
                    } rounded-xl py-3 pl-11 pr-11 text-sm text-slate-100 focus:outline-none focus:border-primary transition-colors`}
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 6, message: 'Password must be at least 6 characters' },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <span className="text-[10px] text-destructive font-semibold">{errors.password.message}</span>}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    className={`w-full bg-slate-950/60 border ${
                      errors.confirmPassword ? 'border-destructive' : 'border-slate-800'
                    } rounded-xl py-3 pl-11 pr-4 text-sm text-slate-100 focus:outline-none focus:border-primary transition-colors`}
                    {...register('confirmPassword', {
                      required: 'Please confirm your password',
                      validate: (value) => value === password || 'Passwords do not match',
                    })}
                  />
                </div>
                {errors.confirmPassword && (
                  <span className="text-[10px] text-destructive font-semibold">{errors.confirmPassword.message}</span>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover-scale disabled:opacity-60 shadow-lg shadow-primary/25 mt-4"
              >
                {loading ? <Loader2 className="animate-spin" size={18} /> : 'Reset Password'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Password Updated</h2>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Your password has been successfully updated. You can now log in using your new credentials.
            </p>
            <Link to="/login">
              <button className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl py-3 text-sm hover-scale mt-6 shadow-lg shadow-primary/25">
                Go to Login Page
              </button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
