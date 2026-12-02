'use client';
import React, { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Badge } from './badge';
import { Button } from './button';
import { TextField } from './input';
import { OtpInput, type OtpStatus } from './otp-input';
import { Separator } from './separator';

export type AuthScreenMode = 'sign-in' | 'sign-up' | 'otp' | 'forgot';
export type AuthScreenVariant = 'split' | 'centered';

export type AuthScreenProps = {
  /** Layout presentation: `'split'` (editorial brand panel + auth card, default) or `'centered'`. */
  variant?: AuthScreenVariant;
  /** Initial authentication view. Defaults to `'sign-in'`. */
  defaultMode?: AuthScreenMode;
  /** Initial account email, including the address for a host-provided OTP challenge. */
  defaultEmail?: string;
  /** Product or workspace brand name. Defaults to `'BIU Cloud'`. */
  brandName?: string;
  /** Enables local preview interactions for actions without a handler. Defaults to `false`. */
  demo?: boolean;
  /** Expected 6-digit code for a local OTP preview. Ignored when `onVerifyOtp` is provided. */
  demoOtpCode?: string;
  /** Performs sign-in. Return or resolve `false`, throw, or reject to show a failure. */
  onSignIn?: (payload: { email: string; password: string }) => unknown;
  /** Performs account creation. Return or resolve `false`, throw, or reject to show a failure. */
  onSignUp?: (payload: { name: string; email: string; password: string }) => unknown;
  /** Verifies the entered code. Return or resolve `false`, throw, or reject to show a failure. */
  onVerifyOtp?: (payload: { email: string; code: string }) => unknown;
  /** Sends the sign-in code. Return or resolve `false`, throw, or reject to keep the password view open. */
  onSendOtp?: (payload: { email: string }) => unknown;
  /** Requests a reset link. Return or resolve `false`, throw, or reject to show a failure. */
  onSendResetLink?: (payload: { email: string }) => unknown;
  /** Starts OAuth. Return or resolve `false`, throw, or reject to show a failure. */
  onOAuth?: (provider: 'github' | 'google') => unknown;
  /** Heading tag used for the auth card title. Defaults to `'h1'`; pass `'h2'` when embedded under a page `<h1>`. */
  headingAs?: 'h1' | 'h2';
  className?: string;
  style?: CSSProperties;
};

export function AuthScreen({
  variant = 'split',
  defaultMode = 'sign-in',
  defaultEmail,
  brandName = 'BIU Cloud',
  demo = false,
  demoOtpCode,
  onSignIn,
  onSignUp,
  onVerifyOtp,
  onSendOtp,
  onSendResetLink,
  onOAuth,
  headingAs: HeadingTag = 'h1',
  className,
  style,
}: AuthScreenProps) {
  const previewOtp = !onVerifyOtp && (demo || demoOtpCode !== undefined);
  const previewCode = demoOtpCode ?? '123456';
  const [mode, setMode] = useState<AuthScreenMode>(defaultMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(defaultEmail ?? (demo || previewOtp ? 'alex@acme.com' : ''));
  const [challengedEmail, setChallengedEmail] = useState(defaultMode === 'otp' ? defaultEmail : undefined);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [otp, setOtp] = useState('');
  const [otpStatus, setOtpStatus] = useState<OtpStatus>('idle');
  const [otpError, setOtpError] = useState('');
  const [pending, setPending] = useState(false);
  const requestRef = useRef<object | null>(null);

  useLayoutEffect(
    () => () => {
      requestRef.current = null;
    },
    [],
  );

  const switchMode = (next: AuthScreenMode) => {
    requestRef.current = null;
    setPending(false);
    setMode(next);
    setError('');
    setNotice('');
    setOtp('');
    setOtpStatus('idle');
    setOtpError('');
  };

  const runAction = async (action: () => unknown, onSuccess: () => void, onFailure: () => void) => {
    const request = {};
    requestRef.current = request;
    setPending(true);
    try {
      const result = await action();
      if (requestRef.current !== request) return;
      if (result === false) onFailure();
      else onSuccess();
    } catch {
      if (requestRef.current === request) onFailure();
    } finally {
      if (requestRef.current === request) {
        requestRef.current = null;
        setPending(false);
      }
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requestRef.current) return;
    setError('');
    setNotice('');
    const accountName = name.trim();
    if (!email.includes('@')) {
      setError('Enter a valid work email address.');
      return;
    }
    if (mode === 'sign-up' && accountName.length < 2) {
      setError('Enter your full name to create an account.');
      return;
    }
    if (mode === 'sign-up' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'sign-in') {
      if (!password) {
        setError('Enter your password.');
        return;
      }
      if (onSignIn) {
        void runAction(
          () => onSignIn({ email, password }),
          () => setNotice(`Signed in as ${email}.`),
          () => setError('Unable to sign in. Please try again.'),
        );
      } else if (demo) setNotice(`Demo sign-in completed for ${email}.`);
      else setError('Password sign-in is unavailable.');
    } else {
      if (onSignUp) {
        void runAction(
          () => onSignUp({ name: accountName, email, password }),
          () => setNotice(`Account created for ${accountName}.`),
          () => setError('Unable to create your account. Please try again.'),
        );
      } else if (demo) setNotice(`Demo account creation completed for ${accountName}.`);
      else setError('Account creation is unavailable.');
    }
  };

  const requestOtp = () => {
    if (requestRef.current) return;
    if (previewOtp || (challengedEmail && email === challengedEmail)) {
      switchMode('otp');
      return;
    }
    if (!onSendOtp || !onVerifyOtp) return;
    if (!email.includes('@')) {
      setError('Enter a valid work email address.');
      return;
    }
    setError('');
    setNotice('');
    void runAction(
      () => onSendOtp({ email }),
      () => {
        setChallengedEmail(email);
        switchMode('otp');
      },
      () => setError('Unable to send a verification code. Please try again.'),
    );
  };

  const startOAuth = (provider: 'github' | 'google', name: string) => {
    if (requestRef.current) return;
    setError('');
    setNotice('');
    if (onOAuth) {
      void runAction(
        () => onOAuth(provider),
        () => setNotice(`Continuing with ${name} SSO…`),
        () => setError(`Unable to start ${name} sign-in. Please try again.`),
      );
    } else if (demo) {
      setNotice(`Demo ${name} sign-in started.`);
    }
  };

  const handleOtpComplete = (code: string) => {
    if (requestRef.current) return;
    setNotice('');
    setOtpError('');
    const fail = (message: string) => {
      setOtpStatus('error');
      setOtpError(message);
    };
    if (onVerifyOtp) {
      setOtpStatus('verifying');
      void runAction(
        () => onVerifyOtp({ email, code }),
        () => {
          setOtpStatus('success');
          setNotice(email ? `Verified ${email}.` : 'Verification complete.');
        },
        () => fail('Unable to verify this code. Please try again.'),
      );
    } else if (previewOtp && code === previewCode) {
      setOtpStatus('success');
      setNotice(`Demo verification completed for ${email}.`);
    } else {
      fail(previewOtp ? `Invalid code. Use ${previewCode} for the demo.` : 'Code verification is unavailable.');
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requestRef.current) return;
    setError('');
    setNotice('');
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (onSendResetLink) {
      void runAction(
        () => onSendResetLink({ email }),
        () => setNotice(`Password reset link sent to ${email}.`),
        () => setError('Unable to send a password reset link. Please try again.'),
      );
    } else if (demo) setNotice(`Demo password reset completed for ${email}.`);
    else setError('Password reset is unavailable.');
  };

  return (
    <>
      <style href="biu-auth-screen-v1" precedence="default">
        {css}
      </style>
      <div
        data-biu="auth-screen"
        data-slot="auth-screen"
        data-variant={variant}
        className={className}
        style={style}
      >
        {variant === 'split' && (
          <aside data-biu="as-brand" aria-label="Workspace overview">
            <div data-biu="as-brand-top">
              <span data-biu="as-mark" aria-hidden="true">B</span>
              <strong>{brandName}</strong>
              <Badge size="sm" tone="neutral">v2.0</Badge>
            </div>
            <div data-biu="as-brand-quote">
              <strong data-biu="as-brand-tagline">Ship autonomous workflows with human-grade clarity.</strong>
              <p>
                Compose multi-agent chat, inbox approvals, trace waterfalls, and real-time telemetry from one cohesive
                design system.
              </p>
            </div>
            <div data-biu="as-brand-stats">
              <div>
                <strong>99.98%</strong>
                <span>Uptime SLA</span>
              </div>
              <div>
                <strong>38ms</strong>
                <span>Edge P95</span>
              </div>
              <div>
                <strong>SOC 2</strong>
                <span>Type II ready</span>
              </div>
            </div>
          </aside>
        )}

        <div data-biu="as-panel">
          <div key={mode} data-biu="as-card">
            <div data-biu="as-card-head">
              {variant === 'centered' && (
                <div data-biu="as-centered-logo">
                  <span data-biu="as-mark" aria-hidden="true">B</span>
                  <strong>{brandName}</strong>
                </div>
              )}
              <HeadingTag>
                {mode === 'sign-in' && `Sign in to ${brandName}`}
                {mode === 'sign-up' && `Create your ${brandName} account`}
                {mode === 'otp' && 'Check your email'}
                {mode === 'forgot' && 'Reset your password'}
              </HeadingTag>
              <p>
                {mode === 'sign-in' && (onOAuth || demo
                  ? 'Welcome back — continue with SSO or your work credentials.'
                  : 'Welcome back. Sign in with your work credentials.')}
                {mode === 'sign-up' && 'Start free with 100K monthly tokens and 3 AI agents.'}
                {mode === 'otp' && (previewOtp
                  ? `Use ${previewCode} to preview verification for ${email}.`
                  : `Enter the 6-digit verification code${email ? ` for ${email}` : ''}.`)}
                {mode === 'forgot' && 'Enter your work email to request a one-time reset link.'}
              </p>
            </div>

            {notice && (
              <div data-biu="as-notice" role="status">
                {notice}
              </div>
            )}
            {error && (
              <div data-biu="as-error" role="alert">
                {error}
              </div>
            )}

            {(mode === 'sign-in' || mode === 'sign-up') && (
              <>
                {(onOAuth || demo) && <><div data-biu="as-oauth">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pending}
                    style={{ width: '100%' }}
                    icon={
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                        <path d="M8 1.3a6.7 6.7 0 0 0-2.12 13.06c.34.06.46-.14.46-.32v-1.15c-1.86.4-2.25-.9-2.25-.9-.3-.77-.74-.98-.74-.98-.6-.42.05-.41.05-.41.67.05 1.02.69 1.02.69.6 1.02 1.56.72 1.94.55.06-.43.23-.72.42-.89-1.49-.17-3.05-.74-3.05-3.3 0-.73.26-1.33.69-1.8-.07-.17-.3-.85.07-1.77 0 0 .56-.18 1.84.69a6.4 6.4 0 0 1 3.36 0c1.28-.87 1.84-.69 1.84-.69.37.92.14 1.6.07 1.77.43.47.69 1.07.69 1.8 0 2.57-1.57 3.13-3.06 3.3.24.2.45.61.45 1.24v1.84c0 .18.12.39.46.32A6.7 6.7 0 0 0 8 1.3Z" />
                      </svg>
                    }
                    onClick={() => startOAuth('github', 'GitHub')}
                  >
                    Continue with GitHub
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pending}
                    style={{ width: '100%' }}
                    icon={
                      <svg width="13.5" height="13.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M14.2 8.15c0-.46-.04-.9-.12-1.33H8v2.52h3.48a2.98 2.98 0 0 1-1.29 1.95v1.62h2.09c1.22-1.12 1.92-2.78 1.92-4.76Z" fill="#4285F4" />
                        <path d="M8 14.5c1.75 0 3.22-.58 4.29-1.57l-2.09-1.62c-.58.39-1.32.62-2.2.62-1.69 0-3.13-1.14-3.64-2.68H2.2v1.67A6.49 6.49 0 0 0 8 14.5Z" fill="#34A853" />
                        <path d="M4.36 9.25a3.9 3.9 0 0 1 0-2.5V5.08H2.2a6.5 6.5 0 0 0 0 5.84l2.16-1.67Z" fill="#FBBC05" />
                        <path d="M8 4.07c.95 0 1.8.33 2.48.97l1.86-1.86A6.47 6.47 0 0 0 8 1.5a6.49 6.49 0 0 0-5.8 3.58l2.16 1.67C4.87 5.21 6.31 4.07 8 4.07Z" fill="#EA4335" />
                      </svg>
                    }
                    onClick={() => startOAuth('google', 'Google')}
                  >
                    Continue with Google
                  </Button>
                </div>

                <Separator label="or" /></>}

                <form data-biu="as-form" onSubmit={handlePasswordSubmit}>
                  {mode === 'sign-up' && (
                    <TextField
                      label="Full name"
                      placeholder="Alex Morgan"
                      autoComplete="name"
                      value={name}
                      disabled={pending}
                      onChange={(e) => setName(e.currentTarget.value)}
                    />
                  )}
                  <TextField
                    label="Work email"
                    type="email"
                    placeholder="you@company.com"
                    autoComplete="email"
                    value={email}
                    disabled={pending}
                    onChange={(e) => setEmail(e.currentTarget.value)}
                  />
                  <TextField
                    label="Password"
                    type="password"
                    placeholder={mode === 'sign-up' ? 'At least 6 characters' : undefined}
                    autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                    value={password}
                    disabled={pending}
                    onChange={(e) => setPassword(e.currentTarget.value)}
                  />
                  {mode === 'sign-in' && (
                    <div data-biu="as-links">
                      {(previewOtp || (onVerifyOtp && (onSendOtp || (challengedEmail && email === challengedEmail)))) && (
                        <button type="button" data-biu="as-link" disabled={pending} onClick={requestOtp}>
                          Sign in with 6-digit code
                        </button>
                      )}
                      <button type="button" data-biu="as-link" onClick={() => switchMode('forgot')}>
                        Forgot password?
                      </button>
                    </div>
                  )}
                  <Button type="submit" variant="primary" loading={pending} style={{ width: '100%' }}>
                    {mode === 'sign-in' ? 'Sign in' : 'Create account'}
                  </Button>
                </form>

                <div data-biu="as-switch-row">
                  {mode === 'sign-in' ? (
                    <>
                      <span>New to {brandName}?</span>
                      <button type="button" data-biu="as-link" onClick={() => switchMode('sign-up')}>
                        Create account
                      </button>
                    </>
                  ) : (
                    <>
                      <span>Already have an account?</span>
                      <button type="button" data-biu="as-link" onClick={() => switchMode('sign-in')}>
                        Sign in
                      </button>
                    </>
                  )}
                </div>
              </>
            )}

            {mode === 'otp' && (
              <div data-biu="as-otp-flow">
                <OtpInput
                  length={6}
                  separator
                  align="center"
                  label="Verification code"
                  value={otp}
                  onChange={(val) => {
                    setOtp(val);
                    if (otpStatus === 'error') {
                      setOtpStatus('idle');
                      setOtpError('');
                    }
                  }}
                  onComplete={handleOtpComplete}
                  status={otpStatus}
                />
                {otpError && (
                  <div data-biu="as-error" role="alert">
                    {otpError}
                  </div>
                )}
                <div data-biu="as-switch-row">
                  <button type="button" data-biu="as-link" onClick={() => switchMode('sign-in')}>
                    ← Back to password sign-in
                  </button>
                </div>
              </div>
            )}

            {mode === 'forgot' && (
              <form data-biu="as-form" onSubmit={handleForgotSubmit}>
                <TextField
                  label="Work email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  disabled={pending}
                  onChange={(e) => setEmail(e.currentTarget.value)}
                />
                <Button type="submit" variant="primary" loading={pending} style={{ width: '100%' }}>
                  Send reset link
                </Button>
                <div data-biu="as-switch-row">
                  <button type="button" data-biu="as-link" onClick={() => switchMode('sign-in')}>
                    ← Back to sign in
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;

@layer components.biu-base {
  [data-biu="auth-screen"] {
    --as-bg: var(--biu-color-surface, #ffffff);
    --as-page: var(--biu-color-canvas, #f7f7f8);
    --as-border: var(--biu-color-border, rgba(15, 23, 42, .09));
    --as-ink: var(--biu-color-text, rgba(15, 23, 42, .92));
    --as-muted: var(--biu-color-muted, rgba(15, 23, 42, .60));
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    color: var(--as-ink);
    background: var(--as-page);
    width: 100%;
    height: 100%;
    min-height: 580px;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    box-sizing: border-box;
  }
  [data-biu="auth-screen"][data-variant="split"] {
    grid-template-columns: minmax(280px, 44%) minmax(0, 1fr);
  }
  @media (max-width: 780px) {
    [data-biu="auth-screen"][data-variant="split"] {
      grid-template-columns: 1fr;
    }
    [data-biu="as-brand"] {
      display: none !important;
    }
  }

  [data-biu="as-brand"] {
    padding: 28px 32px;
    background: var(--as-bg);
    border-inline-end: 1px solid var(--as-border);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 24px;
  }
  [data-biu="as-brand-top"],
  [data-biu="as-centered-logo"] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13.5px;
  }
  [data-biu="as-mark"] {
    width: 24px;
    height: 24px;
    border-radius: 7px;
    background: var(--as-ink);
    color: var(--as-bg);
    font-size: 12px;
    line-height: 1;
    font-weight: 700;
    display: inline-grid;
    place-items: center;
  }
  [data-biu="as-brand-quote"] {
    display: grid;
    gap: 10px;
    max-width: 340px;
  }
  [data-biu="as-brand-tagline"] {
    margin: 0;
    font-size: 24px;
    line-height: 1.2;
    font-weight: 630;
    letter-spacing: -0.025em;
  }
  [data-biu="as-brand-quote"] p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--as-muted);
  }
  [data-biu="as-brand-stats"] {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    padding-top: 16px;
    border-top: 1px solid var(--as-border);
  }
  [data-biu="as-brand-stats"] div {
    display: grid;
    gap: 2px;
  }
  [data-biu="as-brand-stats"] strong {
    font-size: 15px;
    font-weight: 630;
    font-variant-numeric: tabular-nums;
  }
  [data-biu="as-brand-stats"] span {
    font-size: 11px;
    color: var(--as-muted);
  }

  [data-biu="as-panel"] {
    display: grid;
    place-items: center;
    padding: 24px;
  }
  [data-biu="as-card"] {
    width: min(100%, 404px);
    padding: 28px 26px;
    border-radius: 16px;
    background: var(--as-bg);
    border: 1px solid var(--as-border);
    box-shadow: var(--biu-shadow-card, 0 12px 30px -16px rgba(15, 23, 42, .12));
    display: grid;
    gap: 16px;
    box-sizing: border-box;
    animation: biu-as-in var(--biu-duration-base, 220ms) var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
  }
  @keyframes biu-as-in {
    from { opacity: 0; transform: translateY(7px) scale(.99); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  [data-biu="as-card-head"] {
    display: grid;
    gap: 6px;
  }
  [data-biu="as-card-head"] :is(h1, h2) {
    margin: 0;
    font-size: 18px;
    font-weight: 630;
    letter-spacing: -0.02em;
  }
  [data-biu="as-card-head"] p {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--as-muted);
  }
  [data-biu="as-oauth"] {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
  }
  [data-biu="as-form"] {
    display: grid;
    gap: 12px;
  }
  [data-biu="as-links"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: -2px;
  }
  [data-biu="as-link"] {
    border: 0;
    padding: 0;
    background: transparent;
    color: var(--as-muted);
    font-family: inherit;
    font-size: 12px;
    line-height: 1.4;
    font-weight: 500;
    cursor: pointer;
    text-decoration: none;
    transition: color 140ms ease;
  }
  [data-biu="as-link"]:hover {
    color: var(--as-ink);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  [data-biu="as-switch-row"] {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 12px;
    color: var(--as-muted);
  }
  [data-biu="as-otp-flow"] {
    display: grid;
    gap: 18px;
    padding-top: 6px;
  }
  [data-biu="as-notice"] {
    padding: 8px 11px;
    border-radius: 9px;
    background: rgba(22, 163, 74, .11);
    color: #15803d;
    font-size: 12px;
    font-weight: 520;
  }
  [data-biu="as-error"] {
    padding: 8px 11px;
    border-radius: 9px;
    background: rgba(220, 38, 38, .1);
    color: #b91c1c;
    font-size: 12px;
    font-weight: 520;
  }
}

@layer components.biu-appearance {
  html[data-appearance="dark"] [data-biu="auth-screen"] {
    --as-bg: #17181c;
    --as-page: #111215;
    --as-border: rgba(255, 255, 255, .1);
    --as-ink: rgba(248, 250, 252, .94);
    --as-muted: rgba(248, 250, 252, .58);
  }
  html[data-appearance="dark"] [data-biu="as-notice"] {
    background: rgba(74, 222, 128, .14);
    color: #4ade80;
  }
  html[data-appearance="dark"] [data-biu="as-error"] {
    background: rgba(248, 113, 113, .14);
    color: #f87171;
  }
}

@layer components.biu-theme {
  html[data-biu-theme="comic"] [data-biu="as-card"] {
    border: 2px solid #171717;
    box-shadow: 4px 4px 0 #171717;
  }
  html[data-biu-theme="comic"] [data-biu="as-brand"] {
    border-inline-end: 2px solid #171717;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="as-card"] {
    border-color: #f5edc8;
    box-shadow: 4px 4px 0 #f5edc8;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="as-brand"] {
    border-inline-end-color: #f5edc8;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-biu="as-card"] {
    animation: none !important;
  }
}
`;
