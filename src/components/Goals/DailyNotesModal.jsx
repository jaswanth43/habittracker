import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiX, FiSave, FiFileText } from 'react-icons/fi';
import './DailyNotesModal.css';

export default function DailyNotesModal({ date, existingNotes, onSave, onClose }) {
    const [notes, setNotes] = useState(existingNotes || '');
    const [saving, setSaving] = useState(false);

    async function handleSave() {
        setSaving(true);
        try {
            await onSave(notes);
            onClose();
        } catch (err) {
            console.error('Error saving notes:', err);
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
                className="modal-content glass-card-static notes-modal"
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={e => e.stopPropagation()}
            >
                <div className="modal-header">
                    <h2><FiFileText size={20} /> Daily Notes</h2>
                    <button className="btn btn-icon btn-ghost" onClick={onClose}>
                        <FiX size={20} />
                    </button>
                </div>

                <p className="notes-date">{date}</p>
                <p className="notes-helper">What did you accomplish today? Write bullet points or short diary notes.</p>

                <textarea
                    className="input textarea notes-textarea"
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder={"• Completed 3 coding challenges\n• Read 20 pages of book\n• Feeling good about progress today!"}
                    rows={6}
                    autoFocus
                />

                <div className="modal-actions">
                    <button type="button" className="btn btn-ghost" onClick={onClose}>Skip</button>
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                        <FiSave size={16} /> {saving ? 'Saving...' : 'Save Notes'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
}
