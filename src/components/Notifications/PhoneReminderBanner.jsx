import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { FiPhone, FiX, FiArrowRight } from 'react-icons/fi';
import './PhoneReminderBanner.css';

const DISMISS_KEY = 'streakforge_phone_reminder_dismissed';

export default function PhoneReminderBanner() {
    const { userProfile } = useAuth();
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!userProfile) return;

        // Don't show if phone is already verified
        if (userProfile.phoneVerified && userProfile.whatsappNumber) {
            setVisible(false);
            return;
        }

        // Check if dismissed today
        const dismissed = localStorage.getItem(DISMISS_KEY);
        if (dismissed) {
            const today = new Date().toDateString();
            if (dismissed === today) {
                setVisible(false);
                return;
            }
        }

        // Show after a short delay so it doesn't flash on load
        const timer = setTimeout(() => setVisible(true), 2000);
        return () => clearTimeout(timer);
    }, [userProfile]);

    function handleDismiss() {
        setVisible(false);
        localStorage.setItem(DISMISS_KEY, new Date().toDateString());
    }

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    className="phone-reminder-banner"
                    initial={{ opacity: 0, y: -20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -20, scale: 0.95 }}
                    transition={{ type: 'spring', damping: 20 }}
                >
                    <div className="reminder-icon-wrap">
                        <FiPhone size={20} />
                    </div>
                    <div className="reminder-content">
                        <p className="reminder-title">Stay on track with reminders! 📱</p>
                        <p className="reminder-desc">
                            Add your phone number to get daily WhatsApp reminders for your goals.
                        </p>
                    </div>
                    <Link to="/settings" className="btn btn-sm btn-primary reminder-cta" onClick={handleDismiss}>
                        Set Up <FiArrowRight size={14} />
                    </Link>
                    <button className="btn-icon reminder-close" onClick={handleDismiss} title="Dismiss for today">
                        <FiX size={16} />
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
