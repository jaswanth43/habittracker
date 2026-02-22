import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { getUserGoals } from '../services/goalService';
import CreateGoalModal from '../components/Goals/CreateGoalModal';
import { FiPlus, FiExternalLink } from 'react-icons/fi';
import { BsFire } from 'react-icons/bs';
import './GoalsPage.css';

export default function GoalsPage() {
    const { user } = useAuth();
    const [goals, setGoals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        if (user) loadGoals();
    }, [user]);

    async function loadGoals() {
        try {
            const data = await getUserGoals(user.uid);
            setGoals(data);
        } catch (err) {
            console.error('Error loading goals:', err);
        } finally {
            setLoading(false);
        }
    }

    function handleGoalCreated(newGoal) {
        setGoals(prev => [newGoal, ...prev]);
        setShowModal(false);
    }

    return (
        <div className="goals-page">
            <div className="page-header">
                <div>
                    <h1>Your Goals</h1>
                    <p>Track your daily objectives and build unstoppable streaks</p>
                </div>
                <motion.button
                    className="btn btn-primary btn-lg"
                    onClick={() => setShowModal(true)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                >
                    <FiPlus size={18} /> New Goal
                </motion.button>
            </div>

            {loading ? (
                <div className="goals-grid">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="skeleton" style={{ height: 180, borderRadius: 16 }} />
                    ))}
                </div>
            ) : goals.length === 0 ? (
                <div className="empty-state-full">
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="empty-emoji"
                    >
                        🚀
                    </motion.div>
                    <h2>Start Your Journey</h2>
                    <p>Create your first goal and begin building the habit of consistency.</p>
                    <motion.button
                        className="btn btn-primary btn-lg"
                        onClick={() => setShowModal(true)}
                        whileHover={{ scale: 1.05 }}
                    >
                        <FiPlus size={18} /> Create First Goal
                    </motion.button>
                </div>
            ) : (
                <div className="goals-grid">
                    <AnimatePresence>
                        {goals.map((goal, i) => (
                            <motion.div
                                key={goal.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ delay: i * 0.05 }}
                            >
                                <Link to={`/goals/${goal.id}`} className="goal-card glass-card">
                                    <div className="goal-card-header">
                                        <h3 className="goal-card-title">{goal.title}</h3>
                                        <FiExternalLink size={16} className="goal-card-link" />
                                    </div>
                                    <p className="goal-card-desc">{goal.description || 'No description'}</p>
                                    <div className="goal-card-stats">
                                        <div className="goal-stat">
                                            <span className="goal-stat-value">
                                                <BsFire size={16} className="streak-icon" />
                                                {goal.currentStreak}
                                            </span>
                                            <span className="goal-stat-label">Current</span>
                                        </div>
                                        <div className="goal-stat">
                                            <span className="goal-stat-value">{goal.highestStreak}</span>
                                            <span className="goal-stat-label">Best</span>
                                        </div>
                                        <div className="goal-stat">
                                            <span className="goal-stat-value">{goal.freezeCount}</span>
                                            <span className="goal-stat-label">Freezes</span>
                                        </div>
                                    </div>
                                    {goal.url && (
                                        <div className="goal-card-url">
                                            <FiExternalLink size={12} /> {goal.url.replace(/(^\w+:|^)\/\//, '').substring(0, 30)}...
                                        </div>
                                    )}
                                </Link>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            <AnimatePresence>
                {showModal && (
                    <CreateGoalModal
                        onClose={() => setShowModal(false)}
                        onCreated={handleGoalCreated}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
