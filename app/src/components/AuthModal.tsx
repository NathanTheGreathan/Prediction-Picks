import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BrandPrismCrown } from './BrandCrownLogo';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={!isUsernameSetup ? onClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[390px] rounded-lg bg-[#141519] border border-[#272932] overflow-hidden"
      >
        <div className="px-4 h-12 border-b border-[#272932] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BrandPrismCrown className="w-6 h-[18px] shrink-0" />
            <h2
              id="auth-modal-title"
              className="text-[15px] font-bold text-[#F5F6F8]"
            >
              {isUsernameSetup
                ? 'Choose username'
                : mode === 'SIGN_IN'
                ? 'Sign in to Pick Royale'
                : 'Join Pick Royale'}
            </h2>
          </div>
          {!isUsernameSetup && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication dialog"
              className="h-8 w-8 rounded-md text-[#9A9EA8] hover:text-[#F5F6F8] hover:bg-[#1C1E24] flex items-center justify-center transition-[color,background-color] duration-150"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {!isUsernameSetup && (
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 border-b border-[#272932] bg-[#101114]"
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
              className={`h-10 text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ${
                mode === 'SIGN_IN'
                  ? 'border-[#D4AF37] text-[#F5F6F8]'
                  : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
              }`}
            >
              Sign in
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
              className={`h-10 text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ${
                mode === 'SIGN_UP'
                  ? 'border-[#D4AF37] text-[#F5F6F8]'
                  : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
              }`}
            >
              Sign up
            </button>
          </div>
        )}

        <div className="p-4 space-y-3.5">
          {error && (
            <div
              role="alert"
              className="px-3 py-2 rounded-md bg-[#0B0C0E] border border-[#272932] border-l-2 border-l-[#EF4444] text-[#F5F6F8] text-[12px] flex items-start gap-2"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#EF4444]" aria-hidden="true" />
              <span className="leading-snug">{error}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="px-3 py-2 rounded-md bg-[#0B0C0E] border border-[#272932] border-l-2 border-l-[#22C55E] text-[#F5F6F8] text-[12px] flex items-start gap-2"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#22C55E]" aria-hidden="true" />
              <span className="leading-snug">{notice}</span>
            </div>
          )}

          {isUsernameSetup ? (
            <form onSubmit={handleUsernameSubmit} className="space-y-3">
              <p className="text-[12px] text-[#9A9EA8] leading-relaxed">
                Pick the public display name shown on the live leaderboard and tip-off reveals.
              </p>
              <div className="space-y-1.5">
                <label htmlFor="profile-username" className="block text-[12px] font-semibold text-[#D2D5DD]">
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
                  className="w-full h-10 px-3 rounded-md bg-[#0B0C0E] border border-[#272932] text-[13px] text-[#F5F6F8] placeholder:text-[#6E727D] focus:outline-none focus:border-[#D4AF37] transition-[border-color] duration-150"
                />
                <p className="text-[11px] text-[#9A9EA8]">2–24 characters · Unique across all players</p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-60 text-[#0B0C0E] font-bold text-[13px] transition-[background-color] duration-150 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>Save username</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-[12px] font-semibold text-[#D2D5DD]">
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
                  className="w-full h-10 px-3 rounded-md bg-[#0B0C0E] border border-[#272932] text-[13px] text-[#F5F6F8] placeholder:text-[#6E727D] focus:outline-none focus:border-[#D4AF37] transition-[border-color] duration-150"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-[12px] font-semibold text-[#D2D5DD]">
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
                  className="w-full h-10 px-3 rounded-md bg-[#0B0C0E] border border-[#272932] text-[13px] text-[#F5F6F8] placeholder:text-[#6E727D] focus:outline-none focus:border-[#D4AF37] transition-[border-color] duration-150"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-60 text-[#0B0C0E] font-bold text-[13px] transition-[background-color] duration-150 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{mode === 'SIGN_IN' ? 'Sign in' : 'Create account'}</span>
              </button>

              <p className="text-[11px] text-center text-[#9A9EA8] leading-snug text-balance">
                Free-to-play · 20,000 starting chips · Daily sports picks
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
