'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiPost, setToken } from '@/lib/api';

type Step = 'phone' | 'pin';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const pinInputRef = useRef<HTMLInputElement>(null);

  const formatPhone = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0,3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`;
  };

  const rawPhone = phone.replace(/\D/g, '');

  const handleLogin = async () => {
    if (pin.length !== 6) return;
    setLoading(true);
    setError('');

    try {
      const res = await apiPost('/api/v1/auth/tech-login', {
        phone: rawPhone,
        pin,
      });

      if (!res) return;
      const data = await res.json();

      if (!res.ok) {
        setError(data.detail?.error || 'Invalid phone or PIN.');
        setPin('');
        return;
      }

      setToken(data.access_token);
      localStorage.setItem('crew_user', JSON.stringify({
        id: data.user.id,
        name: data.user.name,
        tenant_id: data.user.tenant_id,
      }));

      router.replace('/route');

    } catch {
      setError('Could not connect. Check your signal and try again.');
    } finally {
      setLoading(false);
    }
  };

  // PIN auto-submits when 6 digits entered
  const handlePinChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 6);
    setPin(digits);
    if (digits.length === 6) {
      setTimeout(() => {
        handleLogin();
      }, 100);
    }
  };

  // Focus PIN input when step changes to 'pin'
  useEffect(() => {
    if (step === 'pin' && pinInputRef.current) {
      pinInputRef.current.focus();
    }
  }, [step]);

  return (
    <div style={{
      minHeight: '100dvh',
      background: '#060606',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      paddingTop: 'calc(24px + env(safe-area-inset-top))',
    }}>
      {/* Logo */}
      <div style={{ marginBottom: '48px', textAlign: 'center' }}>
        <div style={{ fontSize: '26px', fontWeight: 900, letterSpacing: '-0.5px' }}>
          CREW<span style={{ color: '#22C55E' }}>DONE</span>
        </div>
        <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '14px', marginTop: '6px' }}>
          Crew Portal
        </div>
      </div>

      <div style={{ width: '100%', maxWidth: '360px' }}>

        {step === 'phone' ? (
          <>
            <div style={{ fontSize: '22px', fontWeight: 900, color: '#E8EDE9', marginBottom: '8px' }}>
              What's your number?
            </div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '15px', marginBottom: '32px' }}>
              Your manager added you to CrewDone using your phone number.
            </div>

            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="(512) 555-0100"
              value={formatPhone(phone)}
              onChange={(e) => setPhone(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px',
                padding: '16px',
                fontSize: '20px',
                fontWeight: 600,
                color: '#E8EDE9',
                textAlign: 'center',
                letterSpacing: '0.5px',
                marginBottom: '16px',
                outline: 'none',
              }}
            />

            <button
              onClick={() => { if (rawPhone.length === 10) setStep('pin'); }}
              disabled={rawPhone.length !== 10}
              style={{
                width: '100%',
                background: rawPhone.length === 10 ? '#22C55E' : 'rgba(255,255,255,0.08)',
                color: rawPhone.length === 10 ? '#000' : 'rgba(255,255,255,0.25)',
                border: 'none',
                borderRadius: '12px',
                padding: '16px',
                fontSize: '17px',
                fontWeight: 900,
                cursor: rawPhone.length === 10 ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
              }}
            >
              Continue →
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => { setStep('phone'); setPin(''); setError(''); }}
              style={{
                background: 'none',
                border: 'none',
                color: 'rgba(255,255,255,0.4)',
                fontSize: '14px',
                marginBottom: '24px',
                padding: '8px 0',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              ← {formatPhone(phone)}
            </button>

            <div style={{ fontSize: '22px', fontWeight: 900, color: '#E8EDE9', marginBottom: '8px' }}>
              Enter your PIN
            </div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '15px', marginBottom: '32px' }}>
              6-digit PIN set by your manager.
            </div>

            {/* PIN dots visual */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginBottom: '24px' }}>
              {[0,1,2,3,4,5].map(i => (
                <div
                  key={i}
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    background: i < pin.length ? '#22C55E' : 'rgba(255,255,255,0.15)',
                    transition: 'background 0.15s ease',
                  }}
                />
              ))}
            </div>

            {/* Hidden input captures actual PIN */}
            <input
              ref={pinInputRef}
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={pin}
              onChange={(e) => handlePinChange(e.target.value)}
              maxLength={6}
              style={{
                position: 'absolute',
                opacity: 0,
                pointerEvents: 'none',
              }}
            />

            {/* Visible tap area to focus hidden input */}
            <div
              onClick={() => pinInputRef.current?.focus()}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px',
                padding: '16px',
                textAlign: 'center',
                color: 'rgba(255,255,255,0.3)',
                fontSize: '15px',
                cursor: 'text',
                marginBottom: '16px',
              }}
            >
              Tap to enter PIN
            </div>

            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: '10px',
                padding: '12px 16px',
                color: '#EF4444',
                fontSize: '14px',
                textAlign: 'center',
                marginBottom: '16px',
              }}>
                {error}
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={pin.length !== 6 || loading}
              style={{
                width: '100%',
                background: pin.length === 6 && !loading ? '#22C55E' : 'rgba(255,255,255,0.08)',
                color: pin.length === 6 && !loading ? '#000' : 'rgba(255,255,255,0.25)',
                border: 'none',
                borderRadius: '12px',
                padding: '16px',
                fontSize: '17px',
                fontWeight: 900,
                cursor: pin.length === 6 && !loading ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
              }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: 'rgba(255,255,255,0.25)' }}>
              Forgot your PIN? Ask your manager to reset it.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
