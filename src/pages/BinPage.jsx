import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { getDeletedGoals, restoreGoal, permanentlyDeleteGoal } from '../services/goalService';
import { FiTrash2, FiRotateCcw, FiAlertTriangle } from 'react-icons/fi';
import './BinPage.css';

export default function BinPage() {
    const { user } = useAuth();
    const [deletedGoals, setDeletedGoals] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) loadBin();
    }, [user]);

    async function loadBin() {
        try {
            const data = await getDeletedGoals(user.uid);
            setDeletedGoals(data);
        } catch (err) {
            console.error('Error loading bin:', err);
        } finally {
            setLoading(false);
        }
    }

    async function handleRestore(goalId) {
        try {
            await restoreGoal(goalId);
            setDeletedGoals(prev => prev.filter(g => g.id !== goalId));
        } catch (err) {
            console.error('Error restoring goal:', err);
        }
    }

    async function handlePermanentDelete(goalId, title) {
        if (!window.confirm(`Permanently delete "${title}"? This cannot be undone and all logs will be deleted.`)) return;
        try {
            await permanentlyDeleteGoal(goalId);
            setDeletedGoals(prev => prev.filter(g => g.id !== goalId));
        } catch (err) {
            console.error('Error permanently deleting:', err);
        }
    }

    async function handleEmptyBin() {
        if (!window.confirm('Permanently delete ALL goals in the bin? This cannot be undone.')) return;
        try {
            await Promise.all(deletedGoals.map(g => permanentlyDeleteGoal(g.id)));
            setDeletedGoals([]);
        } catch (err) {
            console.error('Error emptying bin:', err);
        }
    }

    return (
        <div className="bin-page">
            <div className="page-header">
                <div>
                    <h1><FiTrash2 size={28} /> Bin</h1>
                    <p>Deleted goals are stored here. Restore or permanently delete them.</p>
                </div>
                {deletedGoals.length > 0 && (
                    <button className="btn btn-outline btn-danger" onClick={handleEmptyBin}>
                        <FiAlertTriangle size={16} /> Empty Bin
                    </button>
                )}
            </div>

            {loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 12 }} />)}
                </div>
            ) : deletedGoals.length === 0 ? (
                <motion.div
                    className="empty-state-full"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    <span className="empty-emoji">🗑️</span>
                    <h2>Bin is empty</h2>
                    <p>Deleted goals will appear here</p>
                </motion.div>
            ) : (
                <div className="bin-list">
                    <AnimatePresence>
                        {deletedGoals.map(goal => (
                            <motion.div
                                key={goal.id}
                                className="bin-item glass-card-static"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -100 }}
                                layout
                            >
                                <div className="bin-item-info">
                                    <h3>{goal.title}</h3>
                                    <p className="bin-item-desc">{goal.description || 'No description'}</p>
                                    <p className="bin-item-meta">
                                        Streak was: {goal.currentStreak || 0} days • Best: {goal.highestStreak || 0} days
                                    </p>
                                </div>
                                <div className="bin-item-actions">
                                    <button
                                        className="btn btn-sm btn-success"
                                        onClick={() => handleRestore(goal.id)}
                                        title="Restore goal (streak resets to 0)"
                                    >
                                        <FiRotateCcw size={14} /> Restore
                                    </button>
                                    <button
                                        className="btn btn-sm btn-danger"
                                        onClick={() => handlePermanentDelete(goal.id, goal.title)}
                                        title="Delete permanently"
                                    >
                                        <FiTrash2 size={14} /> Delete Forever
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            <div className="bin-info">
                <p><FiAlertTriangle size={14} /> Restored goals will start with a fresh streak (0 days).</p>
            </div>
        </div>
    );
}
