import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, LogIn, UserPlus, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BrandCrownLogo } from './BrandCrownLogo';

export type AuthModalMode = 'SIGN_IN' | 'SIGN_UP' | 'USERNAME';

interface AuthModalProps {
  isOpen: boolean;
  mode: AuthModalMode;
  userId?: string | null;
  onModeChange: (mode: AuthModalMode) => void;
  onClose: () => void;
  onUsernameSaved: (username: string) => void;
  onAuthSuccess: (message: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  mode,
  userId,
  onModeChange,
  onClose,
  onUsernameSaved,
  onAuthSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const isUsernameSetup = mode === 'USERNAME';

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'SIGN_IN') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) throw signInError;
        onAuthSuccess('Signed in. Loading your tournament entry...');
        onClose();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          onAuthSuccess('Account created! Choose your leaderboard username.');
          onModeChange('USERNAME');
        } else {
          setNotice('Check your email to confirm your account, then sign in.');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = username.trim();
    if (cleaned.length < 2 || cleaned.length > 24) {
      setError('Username must be between 2 and 24 characters.');
      return;
    }
    if (!userId) {
      setError('You must be signed in to set a username.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({ id: userId, username: cleaned });

      if (insertError) {
        if (insertError.code === '23505') {
          setError('That username is already taken. Try another one.');
        } else {
          setError(insertError.message);
        }
        return;
      }

      onUsernameSaved(cleaned);
      onAuthSuccess(`Welcome, ${cleaned}!`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save username.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-[390px] rounded-2xl bg-[#0A1120] border border-[#1E2E4A] shadow-2xl overflow-hidden">
        <div className="px-4 py-3.5 bg-[#0D1628] border-b border-[#1E2E4A] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BrandCrownLogo className="w-6 h-5 shrink-0" />
            <h2
              id="auth-modal-title"
              className="font-display text-base font-bold tracking-wider uppercase text-white"
            >
              {isUsernameSetup
                ? 'Choose Username'
                : mode === 'SIGN_IN'
                ? 'Sign In'
                : 'Create Account'}
            </h2>
          </div>
          {!isUsernameSetup && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication dialog"
              className="h-8 w-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-4 space-y-4">
          {!isUsernameSetup && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#131E33] border border-[#1E2E4A] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  onModeChange('SIGN_IN');
                }}
                className={`min-h-[34px] text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  mode === 'SIGN_IN'
                    ? 'bg-[#D4AF37] text-[#0A1120] font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  onModeChange('SIGN_UP');
                }}
                className={`min-h-[34px] text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  mode === 'SIGN_UP'
                    ? 'bg-[#D4AF37] text-[#0A1120] font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Up</span>
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="px-3 py-2.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
              <span className="leading-snug">{error}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="px-3 py-2.5 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/40 text-emerald-200 text-xs flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#22C55E]" aria-hidden="true" />
              <span className="leading-snug">{notice}</span>
            </div>
          )}

          {isUsernameSetup ? (
            <form onSubmit={handleUsernameSubmit} className="space-y-3.5">
              <p className="text-xs text-slate-300 leading-relaxed">
                Pick the public display name shown on the live leaderboard and tip-off reveals.
              </p>
              <div className="space-y-1.5">
                <label htmlFor="profile-username" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Leaderboard Username
                </label>
                <input
                  id="profile-username"
                  type="text"
                  autoFocus
                  required
                  minLength={2}
                  maxLength={24}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. SharpDeck"
                  className="w-full h-11 px-3 rounded-xl bg-[#131E33] border border-[#1E2E4A] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF37]"
                />
                <p className="text-[10px] text-slate-500">2–24 characters · Unique across all players</p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-60 text-[#0A1120] font-bold text-sm transition-colors flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>Save Username</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3 rounded-xl bg-[#131E33] border border-[#1E2E4A] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'SIGN_IN' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3 rounded-xl bg-[#131E33] border border-[#1E2E4A] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-60 text-[#0A1120] font-bold text-sm transition-colors flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{mode === 'SIGN_IN' ? 'Sign In' : 'Create Account'}</span>
              </button>

              <p className="text-[11px] text-center text-slate-400 leading-snug">
                Free-to-play daily tournament · 20,000 starting chips · Market-fair odds
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
