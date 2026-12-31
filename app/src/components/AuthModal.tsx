import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BrandCrownLogo } from './BrandCrownLogo';

export type AuthModalMode = 'SIGN_IN' | 'USERNAME';

type AuthStep = 'EMAIL' | 'CODE';

const RESEND_COOLDOWN_SECONDS = 60;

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
  const [step, setStep] = useState<AuthStep>('EMAIL');
  const [email, setEmail] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [code, setCode] = useState('');
  const [username, setUsername] = useState('');
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setStep('EMAIL');
      setSentEmail('');
      setCode('');
      setUsername('');
      setVerifiedUserId(null);
      setSubmitting(false);
      setResending(false);
      setResendCooldown(0);
      setError(null);
      setNotice(null);
    }
  }, [isOpen]);

  useEffect(() => {
    setError(null);
    setNotice(null);
  }, [mode]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const isUsernameSetup = mode === 'USERNAME';

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: true,
        },
      });
      if (otpError) throw otpError;

      setSentEmail(normalizedEmail);
      setCode('');
      setStep('CODE');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (!sentEmail || resending || resendCooldown > 0) return;
    setError(null);
    setNotice(null);
    setResending(true);

    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: sentEmail,
        options: {
          shouldCreateUser: true,
        },
      });
      if (otpError) throw otpError;

      setCode('');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setNotice(`A new verification code was sent to ${sentEmail}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend verification code.');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanedCode = code.replace(/\D/g, '');
    if (cleanedCode.length < 6) {
      setError('Enter the verification code sent to your email.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: sentEmail,
        token: cleanedCode,
        type: 'email',
      });
      if (verifyError) throw verifyError;

      const nextUserId = data.user?.id ?? data.session?.user?.id ?? null;
      setVerifiedUserId(nextUserId);

      if (nextUserId) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', nextUserId)
          .maybeSingle();

        if (!profileError && !profile?.username) {
          onAuthSuccess('Email verified. Choose your leaderboard username.');
          onModeChange('USERNAME');
          return;
        }
      }

      onAuthSuccess('Signed in. Loading your tournament entry...');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired verification code.');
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
    const activeUserId = userId ?? verifiedUserId;
    if (!activeUserId) {
      setError('You must be signed in to set a username.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({ id: activeUserId, username: cleaned });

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

  const modalTitle = isUsernameSetup
    ? 'Choose username'
    : step === 'CODE'
    ? 'Enter verification code'
    : 'Sign in with email';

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
            <BrandCrownLogo className="w-5 h-4 shrink-0" />
            <h2
              id="auth-modal-title"
              className="text-[15px] font-bold text-[#F5F6F8]"
            >
              {modalTitle}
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
          ) : step === 'EMAIL' ? (
            <form onSubmit={handleSendCode} className="space-y-3">
              <p className="text-[12px] text-[#9A9EA8] leading-relaxed">
                Enter your email to get a one-time sign-in code. No password needed—new accounts are created automatically.
              </p>
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-[12px] font-semibold text-[#D2D5DD]">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoFocus
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 rounded-md bg-[#0B0C0E] border border-[#272932] text-[13px] text-[#F5F6F8] placeholder:text-[#6E727D] focus:outline-none focus:border-[#D4AF37] transition-[border-color] duration-150"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-60 text-[#0B0C0E] font-bold text-[13px] transition-[background-color] duration-150 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Mail className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Send code</span>
              </button>

              <p className="text-[11px] text-center text-[#9A9EA8] leading-snug text-balance">
                Free-to-play · 20,000 starting chips · Market-fair odds
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} className="space-y-3">
              <p className="text-[12px] text-[#9A9EA8] leading-relaxed">
                We emailed a one-time code to <span className="text-[#F5F6F8] font-medium">{sentEmail}</span>. Enter it below to sign in.
              </p>
              <div className="space-y-1.5">
                <label htmlFor="auth-code" className="block text-[12px] font-semibold text-[#D2D5DD]">
                  Verification code
                </label>
                <input
                  id="auth-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoFocus
                  required
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 8);
                    setCode(digitsOnly);
                    if (error) setError(null);
                  }}
                  placeholder="123456"
                  className="w-full h-11 px-3 rounded-md bg-[#0B0C0E] border border-[#272932] text-center font-mono text-[18px] font-bold tracking-[0.28em] text-[#F5F6F8] placeholder:text-[#4F535E] placeholder:tracking-[0.28em] focus:outline-none focus:border-[#D4AF37] transition-[border-color] duration-150"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || code.length < 6}
                className="w-full h-10 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-60 text-[#0B0C0E] font-bold text-[13px] transition-[background-color] duration-150 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>Verify &amp; sign in</span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    setStep('EMAIL');
                    setCode('');
                    setError(null);
                    setNotice(null);
                  }}
                  className="inline-flex items-center gap-1 text-[#9A9EA8] hover:text-[#F5F6F8] transition-colors duration-150"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Change email</span>
                </button>

                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resending || resendCooldown > 0}
                  className="text-[#D4AF37] hover:text-[#E5C158] disabled:text-[#6E727D] disabled:cursor-not-allowed font-semibold transition-colors duration-150"
                >
                  {resending
                    ? 'Sending...'
                    : resendCooldown > 0
                    ? `Resend code (${resendCooldown}s)`
                    : 'Resend code'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
