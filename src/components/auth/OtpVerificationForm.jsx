import React, { useState, useEffect } from 'react';
import { FiKey, FiArrowRight, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import { verifyOtp, resendVerification } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function OtpVerificationForm({ email, onBack }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(60);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await verifyOtp({ email, otp: otp.trim() });
      login(res.accessToken, res.user, res.usernameGenerated);
      const uname = res.user?.username || 'user';
      navigate(`/u/${encodeURIComponent(uname)}/dashboard`);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfoMsg('');
    setResending(true);
    try {
      const res = await resendVerification(email);
      setInfoMsg(res.message || 'A new OTP has been sent to your email.');
      setSecondsLeft(60);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <form onSubmit={handleVerify} className="auth-form">
      <p className="auth-card-subtitle" style={{ marginBottom: '14px' }}>
        We sent a 6-digit verification code to <strong>{email}</strong>. Enter it below to verify your account.
      </p>

      {error && (
        <div className="auth-alert error" style={{ marginBottom: '12px' }}>
          <FiAlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {infoMsg && (
        <div className="auth-alert success" style={{ marginBottom: '12px' }}>
          <FiCheckCircle size={15} />
          <span>{infoMsg}</span>
        </div>
      )}

      <div className="auth-field-group">
        <label className="auth-field-label">Verification OTP</label>
        <div className="auth-input-container">
          <FiKey className="auth-input-icon-left" size={15} />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            placeholder="Enter 6-digit OTP"
            className="auth-input-styled"
            autoFocus
          />
        </div>
      </div>

      <button type="submit" disabled={loading} className="auth-submit-btn" style={{ marginTop: '14px' }}>
        {loading ? 'Verifying...' : (
          <>
            <span>Verify &amp; Continue</span>
            <FiArrowRight size={15} />
          </>
        )}
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', fontSize: '12px' }}>
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || secondsLeft > 0}
          style={{
            background: 'none',
            border: 'none',
            color: secondsLeft > 0 ? '#64748b' : '#818cf8',
            cursor: secondsLeft > 0 ? 'not-allowed' : 'pointer',
            padding: 0,
            fontWeight: 600,
          }}
        >
          {resending ? 'Sending...' : secondsLeft > 0 ? `Resend OTP (${secondsLeft}s)` : 'Resend OTP'}
        </button>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0 }}
          >
            Change email
          </button>
        )}
      </div>
    </form>
  );
}
