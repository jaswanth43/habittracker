import { useState } from 'react';
import { motion } from 'framer-motion';
import { updateGoal } from '../../services/goalService';
import { FiX, FiSave, FiExternalLink, FiBell, FiGlobe } from 'react-icons/fi';
import '../Goals/CreateGoalModal.css';

export default function EditGoalModal({ goal, onClose, onUpdated }) {
    const [title, setTitle] = useState(goal.title || '');
    const [description, setDescription] = useState(goal.description || '');
    const [url, setUrl] = useState(goal.url || '');
    const [reminderEnabled, setReminderEnabled] = useState(goal.reminderEnabled || false);
    const [isPublic, setIsPublic] = useState(goal.isPublic || false);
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
            const updates = {
                title: title.trim(),
                description: description.trim(),
                url: url.trim(),
                reminderEnabled,
                isPublic
            };
            await updateGoal(goal.id, updates);
            onUpdated({ ...goal, ...updates });
        } catch (err) {
            setError('Failed to update goal. Please try again.');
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
                className="modal-content glass-card-static"
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={e => e.stopPropagation()}
            >
                <div className="modal-header">
                    <h2>Edit Goal</h2>
                    <button className="btn btn-icon btn-ghost" onClick={onClose}>
                        <FiX size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="form-group">
                        <label className="label">Goal Title *</label>
                        <input
                            className="input"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder="e.g., Practice coding for 1 hour"
                        />
                    </div>

                    <div className="form-group">
                        <label className="label">Description</label>
                        <textarea
                            className="input textarea"
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            placeholder="Describe your goal..."
                            rows={3}
                        />
                    </div>

                    <div className="form-group">
                        <label className="label"><FiExternalLink size={14} /> Related URL</label>
                        <input
                            className="input"
                            type="url"
                            value={url}
                            onChange={e => setUrl(e.target.value)}
                            placeholder="https://..."
                        />
                    </div>

                    <div className="toggle-row">
                        <div className="toggle-info">
                            <FiBell size={16} />
                            <span>WhatsApp Reminders</span>
                        </div>
                        <div
                            className={`toggle ${reminderEnabled ? 'active' : ''}`}
                            onClick={() => setReminderEnabled(!reminderEnabled)}
                        />
                    </div>

                    <div className="toggle-row">
                        <div className="toggle-info">
                            <FiGlobe size={16} />
                            <span>Public Goal</span>
                        </div>
                        <div
                            className={`toggle ${isPublic ? 'active' : ''}`}
                            onClick={() => setIsPublic(!isPublic)}
                        />
                    </div>

                    {error && <p className="form-error">{error}</p>}

                    <div className="modal-actions">
                        <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            <FiSave size={16} /> {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
}
