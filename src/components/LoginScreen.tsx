import { useCallback, useEffect, useRef, useState } from 'react';
import { Fingerprint, Delete, ShieldCheck, Check, Loader2, ScanFace } from 'lucide-react';

const CORRECT_PIN = '2003';
const BIO_CRED_KEY = 'bek-ai-biometric-cred-id';

function getStoredCredId(): string | null {
  try {
    return localStorage.getItem(BIO_CRED_KEY);
  } catch {
    return null;
  }
}

function b64UrlToBytes(b64: string): Uint8Array {
  const normalized = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const raw = atob(normalized + pad);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function bytesToB64Url(bytes: Uint8Array): string {
  let raw = '';
  bytes.forEach((b) => (raw += String.fromCharCode(b)));
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export default function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [phase, setPhase] = useState<'pin' | 'offer'>('pin');
  const [bioSupported, setBioSupported] = useState(false);
  const [bioEnrolled, setBioEnrolled] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);
  const pinRef = useRef('');

  useEffect(() => {
    const check = async () => {
      setBioEnrolled(!!getStoredCredId());
      try {
        const supported =
          typeof window !== 'undefined' &&
          !!window.PublicKeyCredential &&
          typeof navigator.credentials?.create === 'function';
        if (!supported) {
          setBioSupported(false);
          return;
        }
        const platform = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.();
        setBioSupported(!!platform);
      } catch {
        setBioSupported(false);
      }
    };
    check();
  }, []);

  const submitPin = useCallback(
    (value: string) => {
      if (value === CORRECT_PIN) {
        if (bioEnrolled) {
          onSuccess();
        } else {
          setPhase('offer');
        }
      } else {
        setError('PIN kod xato! Qayta tering.');
        setShaking(true);
        setTimeout(() => {
          setShaking(false);
          pinRef.current = '';
          setPin('');
          setError('');
        }, 700);
      }
    },
    [bioEnrolled, onSuccess]
  );

  const addDigit = useCallback(
    (d: string) => {
      if (bioBusy) return;
      const next = (pinRef.current + d).slice(0, 4);
      pinRef.current = next;
      setPin(next);
      setError('');
      if (next.length === 4) {
        setTimeout(() => submitPin(next), 150);
      }
    },
    [bioBusy, submitPin]
  );

  const removeDigit = useCallback(() => {
    pinRef.current = pinRef.current.slice(0, -1);
    setPin(pinRef.current);
    setError('');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) addDigit(e.key);
      else if (e.key === 'Backspace') removeDigit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addDigit, removeDigit]);

  const loginBiometric = async () => {
    setError('');
    setBioBusy(true);
    try {
      const credId = getStoredCredId();
      const allow: { id: Uint8Array; type: 'public-key' }[] = credId
        ? [{ id: b64UrlToBytes(credId), type: 'public-key' }]
        : [];
      await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          userVerification: 'required',
          allowCredentials: allow,
          timeout: 60000,
        },
      });
      onSuccess();
    } catch {
      setError('Barmoq izi tasdiqlanmadi. PIN kod bilan kiring.');
    } finally {
      setBioBusy(false);
    }
  };

  const enrollBiometric = async () => {
    setError('');
    setBioBusy(true);
    try {
      const cred = (await navigator.credentials.create({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rp: { name: 'BEK AI Admin' },
          user: {
            id: crypto.getRandomValues(new Uint8Array(16)),
            name: 'admin',
            displayName: 'BEK AI Admin',
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },
            { type: 'public-key', alg: -257 },
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
            residentKey: 'preferred',
          },
          timeout: 60000,
          attestation: 'none',
        },
      })) as PublicKeyCredential | null;
      if (cred) {
        try {
          localStorage.setItem(BIO_CRED_KEY, bytesToB64Url(new Uint8Array(cred.rawId)));
        } catch {
          /* storage blocked */
        }
      }
      onSuccess();
    } catch {
      setError('Barmoq izini ulash bekor qilindi. Keyinroq urinib koʻring.');
      setPhase('pin');
      pinRef.current = '';
      setPin('');
    } finally {
      setBioBusy(false);
    }
  };

  const dots = [0, 1, 2, 3];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[#0A0E17]" />
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-blue-600/10 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl" />

      <div className="w-full max-w-sm relative z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-600/30 mb-4">
            <ShieldCheck className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">BEK AI Admin</h1>
          <p className="text-slate-400 mt-2 text-sm text-center">
            {phase === 'offer' ? 'Xavfsizlikni oshirish' : 'PIN kodni kiriting'}
          </p>
        </div>

        {phase === 'pin' ? (
          <div
            className={`bg-[#111827]/90 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/40 backdrop-blur ${
              shaking ? 'shake' : ''
            }`}
          >
            <div className="flex items-center justify-center gap-4 mb-2">
              {dots.map((i) => (
                <span
                  key={i}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                    i < pin.length
                      ? 'bg-blue-500 border-blue-400 scale-110 shadow-md shadow-blue-500/40'
                      : 'bg-transparent border-slate-600'
                  }`}
                />
              ))}
            </div>
            <p className={`text-center text-xs h-5 mb-6 ${error ? 'text-red-400' : 'text-transparent'}`}>
              {error || 'placeholder'}
            </p>

            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  onClick={() => addDigit(d)}
                  className="h-14 rounded-xl bg-[#0A0E17] border border-white/10 text-white text-xl font-semibold hover:bg-white/5 hover:border-blue-500/40 active:scale-95 transition-all duration-150"
                >
                  {d}
                </button>
              ))}
              <button
                onClick={loginBiometric}
                disabled={!bioEnrolled || !bioSupported || bioBusy}
                title={bioEnrolled ? 'Barmoq izi bilan kirish' : 'Barmoq izi ulanmagan'}
                className={`h-14 rounded-xl border flex items-center justify-center transition-all duration-150 ${
                  bioEnrolled && bioSupported
                    ? 'bg-blue-600/15 border-blue-500/40 text-blue-400 hover:bg-blue-600/25 active:scale-95'
                    : 'bg-[#0A0E17] border-white/5 text-slate-700 cursor-not-allowed'
                }`}
              >
                {bioBusy ? <Loader2 className="w-6 h-6 animate-spin" /> : <Fingerprint className="w-6 h-6" />}
              </button>
              <button
                onClick={() => addDigit('0')}
                className="h-14 rounded-xl bg-[#0A0E17] border border-white/10 text-white text-xl font-semibold hover:bg-white/5 hover:border-blue-500/40 active:scale-95 transition-all duration-150"
              >
                0
              </button>
              <button
                onClick={removeDigit}
                className="h-14 rounded-xl bg-[#0A0E17] border border-white/10 text-slate-400 hover:bg-white/5 hover:text-white active:scale-95 transition-all duration-150 flex items-center justify-center"
              >
                <Delete className="w-6 h-6" />
              </button>
            </div>

            {bioEnrolled && bioSupported && (
              <button
                onClick={loginBiometric}
                disabled={bioBusy}
                className="mt-5 w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all duration-200 active:scale-[0.98] disabled:opacity-60"
              >
                {bioBusy ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Fingerprint className="w-5 h-5" />
                )}
                Barmoq izi bilan kirish
              </button>
            )}
          </div>
        ) : (
          <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/40 backdrop-blur text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mb-4">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <p className="text-white font-semibold mb-1">PIN toʻgʻri!</p>
            <p className="text-slate-400 text-sm mb-6">
              Keyingi safar bir zumda kirish uchun barmoq izi / Face ID ni ulang.
            </p>

            {bioSupported ? (
              <div className="space-y-3">
                <button
                  onClick={enrollBiometric}
                  disabled={bioBusy}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all duration-200 active:scale-[0.98] disabled:opacity-60"
                >
                  {bioBusy ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <ScanFace className="w-5 h-5" />
                  )}
                  Barmoq izini ulash
                </button>
                <button
                  onClick={onSuccess}
                  className="w-full text-slate-400 hover:text-white text-sm font-medium py-3 rounded-xl transition"
                >
                  Hoʻzir emas, panelga kirish
                </button>
              </div>
            ) : (
              <button
                onClick={onSuccess}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3.5 rounded-xl transition active:scale-[0.98]"
              >
                Panelga kirish
              </button>
            )}

            {error && <p className="mt-4 text-xs text-red-400">{error}</p>}
          </div>
        )}

        <p className="text-center text-slate-600 text-[11px] mt-6 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          Himoyalangan boshqaruv paneli
        </p>
      </div>
    </div>
  );
}
