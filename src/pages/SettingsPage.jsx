import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { auth, RecaptchaVerifier, signInWithPhoneNumber } from '../services/firebase';
import { FiSettings, FiUser, FiGlobe, FiVolume2, FiVolumeX, FiSun, FiMoon, FiPhone, FiCheck, FiShield } from 'react-icons/fi';
import './SettingsPage.css';

export default function SettingsPage() {
    const { user, userProfile, updateProfile, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const [saving, setSaving] = useState(false);
    const [name, setName] = useState(userProfile?.name || '');
    const [isPublic, setIsPublic] = useState(userProfile?.isPublic || false);
    const [soundEnabled, setSoundEnabled] = useState(userProfile?.soundEnabled !== false);
    const [whatsappNumber, setWhatsappNumber] = useState(userProfile?.whatsappNumber || '');
    const [message, setMessage] = useState('');

    // OTP states
    const [otpStep, setOtpStep] = useState('idle'); // idle, sending, sent, verifying, verified
    const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
    const [confirmationResult, setConfirmationResult] = useState(null);
    const [otpError, setOtpError] = useState('');
    const [otpTimer, setOtpTimer] = useState(0);
    const otpInputRefs = useRef([]);
    const recaptchaRef = useRef(null);

    const isPhoneVerified = userProfile?.phoneVerified && userProfile?.whatsappNumber === whatsappNumber;

    // OTP timer countdown
    useEffect(() => {
        if (otpTimer <= 0) return;
        const interval = setInterval(() => setOtpTimer(t => t - 1), 1000);
        return () => clearInterval(interval);
    }, [otpTimer]);

    function setupRecaptcha() {
        if (recaptchaRef.current) return;
        recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
            size: 'invisible',
            callback: () => { },
            'expired-callback': () => {
                recaptchaRef.current = null;
            }
        });
    }

    async function handleSendOTP() {
        const phone = whatsappNumber.trim();
        if (!phone) {
            setOtpError('Enter a phone number first');
            return;
        }
        if (!/^\+\d{10,15}$/.test(phone)) {
            setOtpError('Use international format: +91XXXXXXXXXX');
            return;
        }

        setOtpError('');
        setOtpStep('sending');

        try {
            setupRecaptcha();
            const confirmation = await signInWithPhoneNumber(auth, phone, recaptchaRef.current);
            setConfirmationResult(confirmation);
            setOtpStep('sent');
            setOtpTimer(60);
            setOtpCode(['', '', '', '', '', '']);
            // Focus first OTP input
            setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
        } catch (err) {
            console.error('OTP send error:', err);
            recaptchaRef.current = null;
            if (err.code === 'auth/too-many-requests') {
                setOtpError('Too many attempts. Try again later.');
            } else if (err.code === 'auth/invalid-phone-number') {
                setOtpError('Invalid phone number. Use format: +91XXXXXXXXXX');
            } else {
                setOtpError('Failed to send OTP. Check number and try again.');
            }
            setOtpStep('idle');
        }
    }

    async function handleVerifyOTP() {
        const code = otpCode.join('');
        if (code.length !== 6) {
            setOtpError('Enter all 6 digits');
            return;
        }

        setOtpError('');
        setOtpStep('verifying');

        try {
            await confirmationResult.confirm(code);
            // Save verified status
            await updateProfile({
                whatsappNumber: whatsappNumber.trim(),
                phoneVerified: true,
                phoneVerifiedAt: new Date().toISOString()
            });
            setOtpStep('verified');
            setMessage('Phone number verified successfully! ✅');
        } catch (err) {
            console.error('OTP verify error:', err);
            if (err.code === 'auth/invalid-verification-code') {
                setOtpError('Invalid OTP code. Please try again.');
            } else if (err.code === 'auth/code-expired') {
                setOtpError('OTP expired. Send a new one.');
            } else {
                setOtpError('Verification failed. Try again.');
            }
            setOtpStep('sent');
        }
    }

    function handleOTPInput(index, value) {
        if (!/^\d*$/.test(value)) return;

        const newCode = [...otpCode];
        newCode[index] = value.slice(-1);
        setOtpCode(newCode);

        // Auto-advance to next input
        if (value && index < 5) {
            otpInputRefs.current[index + 1]?.focus();
        }

        // Auto-verify when all 6 digits entered
        if (index === 5 && value) {
            const fullCode = newCode.join('');
            if (fullCode.length === 6) {
                setTimeout(() => handleVerifyOTP(), 200);
            }
        }
    }

    function handleOTPKeyDown(index, e) {
        if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
            otpInputRefs.current[index - 1]?.focus();
        }
    }

    function handleOTPPaste(e) {
        e.preventDefault();
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        if (pasted.length === 6) {
            setOtpCode(pasted.split(''));
            otpInputRefs.current[5]?.focus();
            setTimeout(() => handleVerifyOTP(), 200);
        }
    }

    async function handleSave() {
        setSaving(true);
        setMessage('');
        try {
            await updateProfile({
                name: name.trim() || user.displayName,
                isPublic,
                soundEnabled,
                whatsappNumber: whatsappNumber.trim()
            });
            setMessage('Settings saved successfully!');
        } catch (err) {
            setMessage('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="settings-page">
            <div className="page-header">
                <div>
                    <h1><FiSettings size={28} /> Settings</h1>
                    <p>Manage your profile and app preferences</p>
                </div>
            </div>

            <div className="settings-grid">
                {/* Profile */}
                <motion.div className="settings-card glass-card-static" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <h3><FiUser size={18} /> Profile</h3>

                    <div className="settings-profile">
                        <img
                            src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName}&background=6C63FF&color=fff`}
                            alt=""
                            className="settings-avatar"
                        />
                        <div>
                            <p className="settings-name">{user?.displayName}</p>
                            <p className="settings-email">{user?.email}</p>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="label">Display Name</label>
                        <input className="input" value={name} onChange={e => setName(e.target.value)} />
                    </div>

                    {/* Phone Number with OTP */}
                    <div className="form-group">
                        <label className="label"><FiPhone size={14} /> WhatsApp Number (for reminders)</label>
                        <div className="phone-input-row">
                            <input
                                className="input"
                                type="tel"
                                placeholder="+91XXXXXXXXXX"
                                value={whatsappNumber}
                                onChange={e => {
                                    setWhatsappNumber(e.target.value);
                                    if (otpStep === 'verified') setOtpStep('idle');
                                }}
                                disabled={otpStep === 'sending' || otpStep === 'verifying'}
                            />
                            {isPhoneVerified ? (
                                <span className="verified-badge">
                                    <FiCheck size={14} /> Verified
                                </span>
                            ) : (
                                <button
                                    className="btn btn-sm btn-primary otp-send-btn"
                                    onClick={handleSendOTP}
                                    disabled={otpStep === 'sending' || otpStep === 'verifying' || !whatsappNumber.trim()}
                                >
                                    {otpStep === 'sending' ? 'Sending...' : otpStep === 'sent' ? 'Resend OTP' : 'Verify'}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* OTP Input */}
                    <AnimatePresence>
                        {(otpStep === 'sent' || otpStep === 'verifying') && (
                            <motion.div
                                className="otp-section"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                            >
                                <p className="otp-label">
                                    <FiShield size={14} /> Enter the 6-digit OTP sent to {whatsappNumber}
                                </p>
                                <div className="otp-inputs" onPaste={handleOTPPaste}>
                                    {otpCode.map((digit, i) => (
                                        <input
                                            key={i}
                                            ref={el => otpInputRefs.current[i] = el}
                                            className="otp-digit"
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={1}
                                            value={digit}
                                            onChange={e => handleOTPInput(i, e.target.value)}
                                            onKeyDown={e => handleOTPKeyDown(i, e)}
                                            disabled={otpStep === 'verifying'}
                                        />
                                    ))}
                                </div>
                                <div className="otp-actions">
                                    <button
                                        className="btn btn-sm btn-primary"
                                        onClick={handleVerifyOTP}
                                        disabled={otpStep === 'verifying' || otpCode.join('').length < 6}
                                    >
                                        {otpStep === 'verifying' ? 'Verifying...' : 'Verify OTP'}
                                    </button>
                                    {otpTimer > 0 ? (
                                        <span className="otp-timer">Resend in {otpTimer}s</span>
                                    ) : (
                                        <button className="btn btn-sm btn-ghost" onClick={handleSendOTP}>
                                            Resend OTP
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Verified success */}
                    <AnimatePresence>
                        {otpStep === 'verified' && (
                            <motion.div
                                className="otp-verified"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                            >
                                <FiCheck size={18} /> Phone number verified successfully!
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {otpError && <p className="otp-error">{otpError}</p>}
                </motion.div>

                {/* Preferences */}
                <motion.div className="settings-card glass-card-static" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <h3>Preferences</h3>

                    <div className="settings-option">
                        <div>
                            <p className="option-title"><FiGlobe size={16} /> Public Profile</p>
                            <p className="option-desc">Allow others to view your streak data</p>
                        </div>
                        <div
                            className={`toggle ${isPublic ? 'active' : ''}`}
                            onClick={() => setIsPublic(!isPublic)}
                        />
                    </div>

                    <div className="settings-option">
                        <div>
                            <p className="option-title">
                                {soundEnabled ? <FiVolume2 size={16} /> : <FiVolumeX size={16} />} Sound Effects
                            </p>
                            <p className="option-desc">Play sounds on celebrations</p>
                        </div>
                        <div
                            className={`toggle ${soundEnabled ? 'active' : ''}`}
                            onClick={() => setSoundEnabled(!soundEnabled)}
                        />
                    </div>

                    <div className="settings-option">
                        <div>
                            <p className="option-title">
                                {theme === 'dark' ? <FiMoon size={16} /> : <FiSun size={16} />} Dark Mode
                            </p>
                            <p className="option-desc">Toggle dark/light theme</p>
                        </div>
                        <div
                            className={`toggle ${theme === 'dark' ? 'active' : ''}`}
                            onClick={toggleTheme}
                        />
                    </div>
                </motion.div>
            </div>

            {message && (
                <motion.p
                    className={`settings-message ${message.includes('success') || message.includes('verified') ? 'success' : 'error'}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    {message}
                </motion.p>
            )}

            <div className="settings-actions">
                <button className="btn btn-primary btn-lg" onClick={handleSave} disabled={saving}>
                    {saving ? 'Saving...' : 'Save Settings'}
                </button>
                <button className="btn btn-outline" onClick={logout}>
                    Sign Out
                </button>
            </div>

            {/* Hidden recaptcha container */}
            <div id="recaptcha-container"></div>
        </div>
    );
}
