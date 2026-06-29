import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Library, User, Mail, Lock, Home, Shield, Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [memberId, setMemberId] = useState('');
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', formData);
      if (data.success) {
        setSuccess(true);
        setMemberId(data.data.membershipId);
        toast.success('Registration request submitted!');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed. Please check details.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={32} />
          </div>
          <h1 className="text-2xl font-bold font-display text-white mb-2">Registration Submitted!</h1>
          <p className="text-sm text-slate-400 mb-6">
            Your account has been created with Membership ID: <strong className="text-primary font-mono">{memberId}</strong>.
          </p>
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400 text-left mb-6 space-y-2">
            <p className="font-bold text-slate-300">Next Steps:</p>
            <p>1. Check your email for a verification link.</p>
            <p>2. Once verified, the Librarian will approve your membership status to active.</p>
          </div>
          <Link to="/login">
            <button className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl py-3 text-sm hover-scale shadow-lg shadow-primary/25">
              Return to Login
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10">
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/30 mb-3">
            <Library size={22} />
          </div>
          <h1 className="text-xl font-bold font-display tracking-tight text-white">Join Labrary ERP</h1>
          <p className="text-xs text-slate-400 mt-1">Create a self-registered member account</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Full Name */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Full Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="John Doe"
                className={`w-full bg-slate-950/60 border ${
                  errors.name ? 'border-destructive' : 'border-slate-800'
                } rounded-xl py-2.5 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-primary transition-colors`}
                {...register('name', { required: 'Full name is required' })}
              />
            </div>
            {errors.name && <span className="text-[10px] text-destructive font-semibold">{errors.name.message}</span>}
          </div>

          {/* Email */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="email"
                placeholder="name@example.com"
                className={`w-full bg-slate-950/60 border ${
                  errors.email ? 'border-destructive' : 'border-slate-800'
                } rounded-xl py-2.5 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-primary transition-colors`}
                {...register('email', { required: 'Email address is required' })}
              />
            </div>
            {errors.email && <span className="text-[10px] text-destructive font-semibold">{errors.email.message}</span>}
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="password"
                placeholder="••••••••"
                className={`w-full bg-slate-950/60 border ${
                  errors.password ? 'border-destructive' : 'border-slate-800'
                } rounded-xl py-2.5 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-primary transition-colors`}
                {...register('password', { required: 'Password is required', minLength: { value: 6, message: 'Minimum 6 characters' } })}
              />
            </div>
            {errors.password && <span className="text-[10px] text-destructive font-semibold">{errors.password.message}</span>}
          </div>

          {/* Address */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Residential Address</label>
            <div className="relative">
              <Home className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="123 Street, City"
                className={`w-full bg-slate-950/60 border ${
                  errors.address ? 'border-destructive' : 'border-slate-800'
                } rounded-xl py-2.5 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-primary transition-colors`}
                {...register('address', { required: 'Address is required' })}
              />
            </div>
            {errors.address && <span className="text-[10px] text-destructive font-semibold">{errors.address.message}</span>}
          </div>

          {/* ID Proof */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">ID Proof Number (Aadhar / PAN / Passport)</label>
            <div className="relative">
              <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="e.g. 1234-5678-9012"
                className={`w-full bg-slate-950/60 border ${
                  errors.idProof ? 'border-destructive' : 'border-slate-800'
                } rounded-xl py-2.5 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-primary transition-colors`}
                {...register('idProof', { required: 'ID Proof number is required' })}
              />
            </div>
            {errors.idProof && <span className="text-[10px] text-destructive font-semibold">{errors.idProof.message}</span>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover-scale disabled:opacity-60 shadow-lg shadow-primary/25 mt-4"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : 'Submit Register Request'}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:underline font-bold">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
