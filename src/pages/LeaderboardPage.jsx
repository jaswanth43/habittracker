import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { getFriends } from '../services/friendService';
import { getUserGoals } from '../services/goalService';
import { FiTrendingUp } from 'react-icons/fi';
import { BsFire } from 'react-icons/bs';
import './LeaderboardPage.css';

export default function LeaderboardPage() {
    const { user } = useAuth();
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) loadLeaderboard();
    }, [user]);

    async function loadLeaderboard() {
        try {
            // Get own data
            const ownGoals = await getUserGoals(user.uid);
            const ownBestStreak = ownGoals.reduce((max, g) => Math.max(max, g.currentStreak || 0), 0);

            const entries = [{
                name: user.displayName || 'You',
                photoURL: user.photoURL,
                bestStreak: ownBestStreak,
                isYou: true
            }];

            // Get friends
            const friends = await getFriends(user.uid);
            for (const friend of friends) {
                try {
                    const friendGoals = await getUserGoals(friend.friendDocId);
                    const friendBest = friendGoals.reduce((max, g) => Math.max(max, g.currentStreak || 0), 0);
                    entries.push({
                        name: friend.name,
                        photoURL: friend.photoURL,
                        bestStreak: friendBest,
                        isYou: false
                    });
                } catch (err) {
                    // Friend data not accessible
                }
            }

            entries.sort((a, b) => b.bestStreak - a.bestStreak);
            setLeaderboard(entries);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    const medals = ['🥇', '🥈', '🥉'];

    return (
        <div className="leaderboard-page">
            <div className="page-header">
                <div>
                    <h1><FiTrendingUp size={28} /> Leaderboard</h1>
                    <p>See how you stack up against your friends</p>
                </div>
            </div>

            <motion.div
                className="leaderboard-card glass-card-static"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
            >
                {loading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 60, borderRadius: 12 }} />)}
                    </div>
                ) : leaderboard.length <= 1 ? (
                    <div className="empty-state">
                        <span className="empty-icon">🏆</span>
                        <p>Add friends to start competing on the leaderboard!</p>
                    </div>
                ) : (
                    <div className="leaderboard-list">
                        {leaderboard.map((entry, i) => (
                            <motion.div
                                key={i}
                                className={`leaderboard-row ${entry.isYou ? 'is-you' : ''}`}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.05 }}
                            >
                                <div className="leaderboard-rank">
                                    {i < 3 ? (
                                        <span className="medal">{medals[i]}</span>
                                    ) : (
                                        <span className="rank-number">{i + 1}</span>
                                    )}
                                </div>
                                <img
                                    src={entry.photoURL || `https://ui-avatars.com/api/?name=${entry.name}&background=6C63FF&color=fff`}
                                    alt=""
                                    className="leaderboard-avatar"
                                />
                                <div className="leaderboard-info">
                                    <span className="leaderboard-name">
                                        {entry.name} {entry.isYou && <span className="badge badge-primary">You</span>}
                                    </span>
                                </div>
                                <div className="leaderboard-streak">
                                    <BsFire size={16} className="fire-icon" />
                                    <span className="streak-value">{entry.bestStreak}</span>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </motion.div>
        </div>
    );
}
