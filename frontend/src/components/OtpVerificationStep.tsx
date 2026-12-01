import { useState } from 'react';
import { CheckCircle2, Lock, MessageSquareText, ShieldCheck } from 'lucide-react';
import { requestOtp } from '../lib/api';
import type { OtpChallengeResponse } from '../types/domain';

interface OtpVerificationStepProps {
  mobile: string;
  purpose: 'electronic_registration' | 'batch_linking';
  targetId: string;
  consentLabel: string;
  submitLabel: string;
  onVerified: (challengeId: string, otpCode: string) => Promise<void>;
  disabled?: boolean;
}

export function OtpVerificationStep({
  mobile,
  purpose,
  targetId,
  consentLabel,
  submitLabel,
  onVerified,
  disabled = false,
}: OtpVerificationStepProps) {
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [challenge, setChallenge] = useState<OtpChallengeResponse | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestOtp = async () => {
    setError('');
    if (!consentAccepted) {
      setError('Explicit consent must be confirmed before sending an OTP.');
      return;
    }
    setLoading(true);
    try {
      const res = await requestOtp({
        mobile,
        purpose,
        targetId,
        consentAccepted,
        consentText: consentLabel,
      });
      setChallenge(res);
      setOtpInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError('');
    setLoading(true);
    try {
      await onVerified(challenge.challengeId, otpInput.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border border-slate-200 rounded-lg bg-slate-50/70 p-4 space-y-4">
      <div className="flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-semibold text-slate-900">Consent-Gated Mobile OTP Verification</h4>
          <p className="text-xs text-slate-600 mt-0.5">
            OTP verification requires explicit user consent before linking a mobile number to a product or batch record.
          </p>
        </div>
      </div>

      <label className="flex items-start gap-2.5 p-3 bg-white border border-slate-200 rounded-lg cursor-pointer">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => {
            setConsentAccepted(e.target.checked);
            if (!e.target.checked) {
              setChallenge(null);
              setOtpInput('');
            }
          }}
          disabled={disabled || loading}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
        />
        <span className="text-xs text-slate-700 leading-relaxed">{consentLabel}</span>
      </label>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">{error}</div>
      )}

      {!challenge ? (
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">
            Target mobile: <span className="font-mono text-slate-800">{mobile || 'Enter mobile above'}</span>
          </span>
          <button
            type="button"
            onClick={handleRequestOtp}
            disabled={disabled || loading || !consentAccepted || !mobile.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5" />
            {loading ? 'Sending OTP...' : 'Send Consent OTP'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleVerify} className="space-y-3">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <MessageSquareText className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-900">
                <p className="font-medium">Verification SMS sent to {challenge.maskedMobile}</p>
                {challenge.demoOtp ? (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-blue-800">Verification OTP:</span>
                    <button
                      type="button"
                      onClick={() => setOtpInput(challenge.demoOtp || '')}
                      className="inline-flex items-center px-2 py-0.5 bg-blue-600 text-white rounded font-mono font-bold hover:bg-blue-700 text-xs shadow-xs"
                      title="Click to auto-fill"
                    >
                      {challenge.demoOtp}
                    </button>
                    <span className="text-slate-500 text-[11px]">(Click code to auto-fill)</span>
                  </div>
                ) : (
                  <p className="text-slate-600 mt-0.5">Please enter the 6-digit code received on customer's phone.</p>
                )}
                <p className="text-[11px] text-slate-500 mt-1">
                  💡 In development mode, the OTP is also logged in your backend terminal console.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestOtp}
              disabled={loading}
              className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
            >
              Resend
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 6-digit OTP"
              className="flex-1 px-3.5 py-2 text-sm font-mono tracking-widest bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={loading || otpInput.length !== 6}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              {loading ? 'Verifying...' : submitLabel}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
