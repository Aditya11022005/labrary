import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Library, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', formData);
      if (data.success) {
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('user', JSON.stringify(data.user));
        toast.success('Logged in successfully!');
        navigate('/');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/30 mb-4">
            <Library size={24} />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-white">Labrary ERP</h1>
          <p className="text-xs text-slate-400 mt-1">Enterprise Library Resource Planning</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Email input */}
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

          {/* Password input */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-300">Password</label>
              <Link to="/forgot-password" className="text-xs text-primary hover:underline font-semibold">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className={`w-full bg-slate-950/60 border ${
                  errors.password ? 'border-destructive' : 'border-slate-800'
                } rounded-xl py-3 pl-11 pr-11 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-primary transition-colors`}
                {...register('password', { required: 'Password is required' })}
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

          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2 select-none">
              <input
                type="checkbox"
                id="remember"
                className="rounded border-slate-800 bg-slate-950 text-primary focus:ring-primary focus:ring-offset-slate-900 w-4 h-4 cursor-pointer"
              />
              <label htmlFor="remember" className="text-xs font-semibold text-slate-400 cursor-pointer">
                Remember me
              </label>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover-scale disabled:opacity-60 shadow-lg shadow-primary/25 mt-4"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : 'Log In to System'}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-slate-400">
          New member?{' '}
          <Link to="/register" className="text-primary hover:underline font-bold">
            Register a Library Pass
          </Link>
        </div>

        <div className="mt-6 text-center text-xs text-slate-500 border-t border-slate-800 pt-4">
          <p>Demo accounts (seeding on start):</p>
          <p className="font-semibold text-slate-400 mt-1">Librarian: librarian@labrary.com / librarian123</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
