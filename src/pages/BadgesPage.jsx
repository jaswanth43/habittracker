import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { getUserBadges, getBadgeDefinitions, getBadgeById } from '../services/badgeService';
import { FiAward } from 'react-icons/fi';
import './BadgesPage.css';

export default function BadgesPage() {
    const { user } = useAuth();
    const [userBadges, setUserBadges] = useState([]);
    const [loading, setLoading] = useState(true);

    const allBadges = getBadgeDefinitions();

    useEffect(() => {
        if (user) loadBadges();
    }, [user]);

    async function loadBadges() {
        try {
            const data = await getUserBadges(user.uid);
            setUserBadges(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    const earnedIds = new Set(userBadges.map(b => b.badgeId));

    return (
        <div className="badges-page">
            <div className="page-header">
                <div>
                    <h1><FiAward size={28} /> Badges</h1>
                    <p>Earn badges by maintaining streaks and achieving milestones</p>
                </div>
                <div className="badge-counter">
                    <span className="badge-count">{userBadges.length}</span>
                    <span className="badge-total">/ {allBadges.length}</span>
                </div>
            </div>

            <div className="badges-grid">
                {allBadges.map((badge, i) => {
                    const earned = earnedIds.has(badge.id);
                    return (
                        <motion.div
                            key={badge.id}
                            className={`badge-card glass-card-static ${earned ? 'badge-earned' : 'badge-locked'}`}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.05 }}
                            whileHover={{ scale: 1.03 }}
                        >
                            <div className={`badge-icon-container ${earned ? 'earned' : ''}`}>
                                <span className="badge-emoji">{badge.icon}</span>
                            </div>
                            <h3 className="badge-title">{badge.name}</h3>
                            <p className="badge-description">{badge.description}</p>
                            {earned ? (
                                <span className="badge badge-success">Earned ✓</span>
                            ) : (
                                <span className="badge badge-primary">Locked 🔒</span>
                            )}
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
