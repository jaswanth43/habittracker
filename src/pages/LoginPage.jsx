import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { FcGoogle } from 'react-icons/fc';
import { FiTarget, FiTrendingUp, FiAward, FiZap } from 'react-icons/fi';
import './LoginPage.css';

export default function LoginPage() {
    const { loginWithGoogle } = useAuth();

    const features = [
        { icon: <FiTarget size={24} />, title: 'Track Goals', desc: 'Set and track daily goals with ease' },
        { icon: <FiTrendingUp size={24} />, title: 'Build Streaks', desc: 'Never break the chain' },
        { icon: <FiAward size={24} />, title: 'Earn Badges', desc: 'Unlock achievements as you grow' },
        { icon: <FiZap size={24} />, title: 'Stay Motivated', desc: 'Celebratory animations & quotes' },
    ];

    return (
        <div className="login-page">
            <div className="login-bg-orbs">
                <div className="orb orb-1" />
                <div className="orb orb-2" />
                <div className="orb orb-3" />
            </div>

            <div className="login-container">
                <motion.div
                    className="login-hero"
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.7 }}
                >
                    <div className="login-brand">
                        <span className="login-brand-icon">🔥</span>
                        <h1>Streak<span className="text-gradient">Forge</span></h1>
                    </div>
                    <p className="login-tagline">
                        Forge your daily habits into <span className="text-gradient">unbreakable streaks</span>
                    </p>
                    <p className="login-subtitle">
                        Track goals, build consistency, earn rewards, and compete with friends.
                    </p>

                    <div className="login-features">
                        {features.map((f, i) => (
                            <motion.div
                                key={i}
                                className="login-feature"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 + i * 0.1 }}
                            >
                                <div className="login-feature-icon">{f.icon}</div>
                                <div>
                                    <h3>{f.title}</h3>
                                    <p>{f.desc}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>

                <motion.div
                    className="login-card"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.7, delay: 0.2 }}
                >
                    <div className="login-card-inner">
                        <h2>Welcome Back</h2>
                        <p>Sign in to continue your streak journey</p>

                        <motion.button
                            className="google-signin-btn"
                            onClick={loginWithGoogle}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            <FcGoogle size={22} />
                            <span>Continue with Google</span>
                        </motion.button>

                        <p className="login-terms">
                            By signing in, you agree to our Terms of Service and Privacy Policy
                        </p>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
