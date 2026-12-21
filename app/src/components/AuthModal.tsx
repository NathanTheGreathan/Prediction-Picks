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
          onAuthSuccess('Account created. Choose your leaderboard username.');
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070E]/80 backdrop-blur-[3px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={!isUsernameSetup ? onClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-2xl bg-[#111B2E] border border-[#2A3E63] shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        <div className="px-4 py-3.5 bg-[#0C1526] border-b border-[#1C2A44] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BrandCrownLogo className="w-6 h-5 shrink-0" />
            <h2
              id="auth-modal-title"
              className="text-[16px] font-bold tracking-[-0.015em] text-[#F4F7FB]"
            >
              {isUsernameSetup
                ? 'Choose username'
                : mode === 'SIGN_IN'
                ? 'Sign in'
                : 'Create account'}
            </h2>
          </div>
          {!isUsernameSetup && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication dialog"
              className="h-9 w-9 rounded-xl text-[#A7B6CC] hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-[color,background-color] duration-150 ease-snappy"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-4 space-y-4">
          {!isUsernameSetup && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 p-1 bg-[#09101E] border border-[#1C2A44] rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'SIGN_IN'}
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  onModeChange('SIGN_IN');
                }}
                className={`min-h-[36px] text-[13px] font-semibold rounded-lg transition-[background-color,color] duration-150 ease-snappy flex items-center justify-center gap-1.5 ${
                  mode === 'SIGN_IN'
                    ? 'bg-[#DFB94E] text-[#070B14] font-bold'
                    : 'text-[#A7B6CC] hover:text-[#F4F7FB]'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'SIGN_UP'}
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  onModeChange('SIGN_UP');
                }}
                className={`min-h-[36px] text-[13px] font-semibold rounded-lg transition-[background-color,color] duration-150 ease-snappy flex items-center justify-center gap-1.5 ${
                  mode === 'SIGN_UP'
                    ? 'bg-[#DFB94E] text-[#070B14] font-bold'
                    : 'text-[#A7B6CC] hover:text-[#F4F7FB]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign up</span>
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="px-3 py-2.5 rounded-xl bg-[#F87171]/12 border border-[#F87171]/40 text-rose-100 text-[13px] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]" aria-hidden="true" />
              <span className="leading-snug">{error}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="px-3 py-2.5 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/40 text-emerald-100 text-[13px] flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#22C55E]" aria-hidden="true" />
              <span className="leading-snug">{notice}</span>
            </div>
          )}

          {isUsernameSetup ? (
            <form onSubmit={handleUsernameSubmit} className="space-y-3.5">
              <p className="text-[13px] text-[#A7B6CC] leading-relaxed">
                Pick the public display name shown on the live leaderboard and tip-off reveals.
              </p>
              <div className="space-y-1.5">
                <label htmlFor="profile-username" className="block text-[13px] font-semibold text-[#D8E2F0]">
                  Leaderboard username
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
                  className="w-full h-11 px-3.5 rounded-xl bg-[#09101E] border border-[#1C2A44] text-[14px] text-[#F4F7FB] placeholder:text-[#6B7E9E] focus:outline-none focus:border-[#DFB94E] transition-[border-color] duration-150 ease-snappy"
                />
                <p className="text-[12px] text-[#8093B0]">2 to 24 characters · Unique across all players</p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#DFB94E] hover:bg-[#EACA6B] disabled:opacity-60 text-[#070B14] font-bold text-[14px] transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.99] flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>Save username</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-[13px] font-semibold text-[#D8E2F0]">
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
                  className="w-full h-11 px-3.5 rounded-xl bg-[#09101E] border border-[#1C2A44] text-[14px] text-[#F4F7FB] placeholder:text-[#6B7E9E] focus:outline-none focus:border-[#DFB94E] transition-[border-color] duration-150 ease-snappy"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-[13px] font-semibold text-[#D8E2F0]">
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
                  className="w-full h-11 px-3.5 rounded-xl bg-[#09101E] border border-[#1C2A44] text-[14px] text-[#F4F7FB] placeholder:text-[#6B7E9E] focus:outline-none focus:border-[#DFB94E] transition-[border-color] duration-150 ease-snappy"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#DFB94E] hover:bg-[#EACA6B] disabled:opacity-60 text-[#070B14] font-bold text-[14px] transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.99] flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{mode === 'SIGN_IN' ? 'Sign in' : 'Create account'}</span>
              </button>

              <p className="text-[12px] text-center text-[#A7B6CC] leading-snug text-balance">
                Free-to-play · 20,000 starting chips · Market-fair odds
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
