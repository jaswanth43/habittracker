import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { getUserGoals, getAllGoalLogsForUser } from '../services/goalService';
import { getUserBadges } from '../services/badgeService';
import { getFriends } from '../services/friendService';
import StatsCard from '../components/Dashboard/StatsCard';
import AnimatedCounter from '../components/Dashboard/AnimatedCounter';
import ActivityChart from '../components/Dashboard/ActivityChart';
import { FiTarget, FiTrendingUp, FiAward, FiUsers, FiPlus, FiExternalLink } from 'react-icons/fi';
import { BsSnow2, BsFire } from 'react-icons/bs';
import { format } from 'date-fns';
import './DashboardPage.css';

export default function DashboardPage() {
    const { user } = useAuth();
    const [goals, setGoals] = useState([]);
    const [badges, setBadges] = useState([]);
    const [friends, setFriends] = useState([]);
    const [allLogs, setAllLogs] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) loadData();
    }, [user]);

    async function loadData() {
        try {
            const [goalsData, badgesData, friendsData] = await Promise.all([
                getUserGoals(user.uid),
                getUserBadges(user.uid),
                getFriends(user.uid)
            ]);
            setGoals(goalsData);
            setBadges(badgesData);
            setFriends(friendsData);
            // Fetch all logs for chart
            try {
                const logsData = await getAllGoalLogsForUser(user.uid);
                setAllLogs(logsData);
            } catch (e) {
                console.warn('Could not load logs for chart:', e);
            }
        } catch (err) {
            console.error('Error loading dashboard:', err);
        } finally {
            setLoading(false);
        }
    }

    const bestStreak = goals.reduce((max, g) => Math.max(max, g.currentStreak || 0), 0);
    const highestEver = goals.reduce((max, g) => Math.max(max, g.highestStreak || 0), 0);
    const totalFreezes = goals.reduce((sum, g) => sum + (g.freezeCount || 0), 0);
    const today = format(new Date(), 'EEEE, MMMM d');

    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="skeleton" style={{ height: 200, borderRadius: 16 }} />
                <div className="dashboard-grid">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="skeleton" style={{ height: 100, borderRadius: 12 }} />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-page">
            {/* Hero streak section */}
            <motion.div
                className="dashboard-hero glass-card-static"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
            >
                <div className="hero-content">
                    <p className="hero-date">{today}</p>
                    <h1 className="hero-greeting">
                        Welcome back, <span className="text-gradient">{user?.displayName?.split(' ')[0] || 'Champion'}</span>
                    </h1>
                    <p className="hero-subtitle">Keep pushing. Your streak depends on you today.</p>
                </div>
                <div className="hero-streak">
                    <div className="hero-streak-ring animate-glow">
                        <span className="hero-streak-number">
                            <AnimatedCounter value={bestStreak} />
                        </span>
                        <span className="hero-streak-label">Current Best</span>
                    </div>
                </div>
            </motion.div>

            {/* Stats row */}
            <div className="dashboard-grid">
                <StatsCard
                    icon={<BsFire size={22} />}
                    label="Best Streak"
                    value={bestStreak}
                    color="success"
                    delay={0.1}
                    suffix=" days"
                />
                <StatsCard
                    icon={<FiTrendingUp size={22} />}
                    label="Highest Ever"
                    value={highestEver}
                    color="gold"
                    delay={0.2}
                    suffix=" days"
                />
                <StatsCard
                    icon={<BsSnow2 size={22} />}
                    label="Freezes Available"
                    value={totalFreezes}
                    color="freeze"
                    delay={0.3}
                />
                <StatsCard
                    icon={<FiAward size={22} />}
                    label="Badges Earned"
                    value={badges.length}
                    color="primary"
                    delay={0.4}
                />
            </div>

            {/* Activity Chart */}
            <motion.div
                className="dashboard-chart glass-card-static"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
            >
                <ActivityChart goals={goals} allLogs={allLogs} />
            </motion.div>

            {/* Goals & Friends */}
            <div className="dashboard-bottom">
                <motion.div
                    className="dashboard-goals-section glass-card-static"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                >
                    <div className="section-header">
                        <h2><FiTarget size={20} /> Today's Goals</h2>
                        <Link to="/goals" className="btn btn-sm btn-outline">
                            <FiPlus size={14} /> Add Goal
                        </Link>
                    </div>

                    {goals.length === 0 ? (
                        <div className="empty-state">
                            <span className="empty-icon">🎯</span>
                            <p>No goals yet. Create your first goal to start building streaks!</p>
                            <Link to="/goals" className="btn btn-primary">
                                <FiPlus size={16} /> Create Goal
                            </Link>
                        </div>
                    ) : (
                        <div className="goals-list">
                            {goals.map((goal, i) => (
                                <motion.div
                                    key={goal.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.5 + i * 0.05 }}
                                >
                                    <Link to={`/goals/${goal.id}`} className="goal-row">
                                        <div className="goal-row-left">
                                            <div className="goal-row-streak">
                                                <BsFire size={14} />
                                                <span>{goal.currentStreak}</span>
                                            </div>
                                            <div>
                                                <h3 className="goal-row-title">{goal.title}</h3>
                                                <p className="goal-row-desc">{goal.description || 'No description'}</p>
                                            </div>
                                        </div>
                                        <FiExternalLink size={16} className="goal-row-arrow" />
                                    </Link>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </motion.div>

                <motion.div
                    className="dashboard-friends-section glass-card-static"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                >
                    <div className="section-header">
                        <h2><FiUsers size={20} /> Friends</h2>
                        <Link to="/friends" className="btn btn-sm btn-ghost">View All</Link>
                    </div>

                    {friends.length === 0 ? (
                        <div className="empty-state">
                            <span className="empty-icon">👥</span>
                            <p>No friends yet. Add friends to compare streaks!</p>
                            <Link to="/friends" className="btn btn-outline btn-sm">
                                <FiPlus size={14} /> Add Friends
                            </Link>
                        </div>
                    ) : (
                        <div className="friends-preview">
                            {friends.slice(0, 5).map((friend, i) => (
                                <div key={i} className="friend-preview-row">
                                    <img
                                        src={friend.photoURL || `https://ui-avatars.com/api/?name=${friend.name}&background=6C63FF&color=fff&size=32`}
                                        alt={friend.name}
                                        className="friend-avatar-sm"
                                    />
                                    <span className="friend-name">{friend.name}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </motion.div>
            </div>
        </div>
    );
}
