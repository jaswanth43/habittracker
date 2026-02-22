import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { getRandomQuote } from '../../services/quoteService';
import './CelebrationOverlay.css';

export default function CelebrationOverlay({ show, streak, onClose, soundEnabled = true }) {
    const [quote, setQuote] = useState(null);

    useEffect(() => {
        if (show) {
            setQuote(getRandomQuote());
            triggerConfetti();

            if (soundEnabled) {
                try {
                    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                    playSuccessSound(audioCtx);
                } catch (e) {
                    // Audio not available
                }
            }

            const timer = setTimeout(() => {
                onClose();
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [show]);

    function triggerConfetti() {
        const count = 200;
        const defaults = { origin: { y: 0.7 }, zIndex: 9999 };

        function fire(particleRatio, opts) {
            confetti({
                ...defaults,
                particleCount: Math.floor(count * particleRatio),
                spread: 26,
                startVelocity: 55,
                ...opts,
            });
        }

        fire(0.25, { spread: 26, startVelocity: 55 });
        fire(0.2, { spread: 60 });
        fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
        fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
        fire(0.1, { spread: 120, startVelocity: 45 });

        setTimeout(() => {
            confetti({ particleCount: 100, spread: 160, origin: { x: 0.2, y: 0.6 }, zIndex: 9999 });
            confetti({ particleCount: 100, spread: 160, origin: { x: 0.8, y: 0.6 }, zIndex: 9999 });
        }, 300);
    }

    function playSuccessSound(audioCtx) {
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime);
        oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1);
        oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.5);
    }

    return (
        <AnimatePresence>
            {show && (
                <motion.div
                    className="celebration-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                >
                    <motion.div
                        className="celebration-content"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                        onClick={e => e.stopPropagation()}
                    >
                        <motion.div
                            className="celebration-emoji"
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                        >
                            🎉
                        </motion.div>

                        <motion.h2
                            className="celebration-title"
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.3 }}
                        >
                            Goal Completed!
                        </motion.h2>

                        <motion.div
                            className="celebration-streak"
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
                        >
                            <span className="celebration-streak-number">{streak}</span>
                            <span className="celebration-streak-label">Day Streak 🔥</span>
                        </motion.div>

                        {quote && (
                            <motion.div
                                className="celebration-quote"
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.7 }}
                            >
                                <p className="quote-text">"{quote.text}"</p>
                                <p className="quote-author">— {quote.author}</p>
                            </motion.div>
                        )}

                        <motion.button
                            className="btn btn-primary btn-lg celebration-btn"
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.9 }}
                            onClick={onClose}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            Keep Going! 💪
                        </motion.button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
