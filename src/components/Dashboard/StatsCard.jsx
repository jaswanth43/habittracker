import { motion } from 'framer-motion';
import './StatsCard.css';

export default function StatsCard({ icon, label, value, color = 'primary', delay = 0, suffix = '', children }) {
    return (
        <motion.div
            className={`stats-card stats-card-${color}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
        >
            <div className="stats-card-icon">
                {icon}
            </div>
            <div className="stats-card-content">
                <p className="stats-card-label">{label}</p>
                <h3 className="stats-card-value">
                    {value}{suffix}
                </h3>
            </div>
            {children}
        </motion.div>
    );
}
