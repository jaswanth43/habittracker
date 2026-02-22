import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { createGoal } from '../../services/goalService';
import { FiX, FiLink } from 'react-icons/fi';
import './CreateGoalModal.css';

export default function CreateGoalModal({ onClose, onCreated }) {
    const { user } = useAuth();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [url, setUrl] = useState('');
    const [reminderEnabled, setReminderEnabled] = useState(false);
    const [isPublic, setIsPublic] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(e) {
        e.preventDefault();
        if (!title.trim()) {
            setError('Goal title is required');
            return;
        }
        setSaving(true);
        setError('');
        try {
            const goal = await createGoal(user.uid, {
                title: title.trim(),
                description: description.trim(),
                url: url.trim(),
                reminderEnabled,
                isPublic
            });
            onCreated(goal);
        } catch (err) {
            setError('Failed to create goal. Please try again.');
            console.error(err);
        } finally {
            setSaving(false);
        }
    }

    return (
        <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <motion.div
                className="modal-content create-goal-modal"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={e => e.stopPropagation()}
            >
                <div className="modal-header">
                    <h2>Create New Goal</h2>
                    <button className="btn btn-icon btn-ghost" onClick={onClose}>
                        <FiX size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="label">Goal Title *</label>
                        <input
                            className="input"
                            type="text"
                            placeholder="e.g., Practice LeetCode, Daily workout..."
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label className="label">Description</label>
                        <textarea
                            className="input textarea"
                            placeholder="What does this goal involve?"
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            rows={3}
                        />
                    </div>

                    <div className="form-group">
                        <label className="label"><FiLink size={14} /> Link (optional)</label>
                        <input
                            className="input"
                            type="url"
                            placeholder="https://leetcode.com, YouTube URL, etc."
                            value={url}
                            onChange={e => setUrl(e.target.value)}
                        />
                    </div>

                    <div className="form-row">
                        <div className="toggle-wrapper">
                            <div
                                className={`toggle ${reminderEnabled ? 'active' : ''}`}
                                onClick={() => setReminderEnabled(!reminderEnabled)}
                            />
                            <span className="toggle-label">Enable Reminders</span>
                        </div>

                        <div className="toggle-wrapper">
                            <div
                                className={`toggle ${isPublic ? 'active' : ''}`}
                                onClick={() => setIsPublic(!isPublic)}
                            />
                            <span className="toggle-label">Public Goal</span>
                        </div>
                    </div>

                    {error && <p className="form-error">{error}</p>}

                    <div className="modal-actions">
                        <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving ? 'Creating...' : 'Create Goal 🎯'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
}
