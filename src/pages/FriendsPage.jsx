import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { sendFriendRequest, getFriends, getPendingRequests, acceptFriendRequest, rejectFriendRequest, removeFriend } from '../services/friendService';
import { FiUserPlus, FiCheck, FiX, FiUsers } from 'react-icons/fi';
import './FriendsPage.css';

export default function FriendsPage() {
    const { user } = useAuth();
    const [friends, setFriends] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (user) loadData();
    }, [user]);

    async function loadData() {
        try {
            const [friendsData, pendingData] = await Promise.all([
                getFriends(user.uid),
                getPendingRequests(user.uid)
            ]);
            setFriends(friendsData);
            setPendingRequests(pendingData);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function handleSendRequest(e) {
        e.preventDefault();
        if (!email.trim()) return;
        setSending(true);
        setMessage('');
        try {
            await sendFriendRequest(user.uid, email.trim());
            setMessage('Friend request sent!');
            setEmail('');
        } catch (err) {
            setMessage(err.message || 'Failed to send request');
        } finally {
            setSending(false);
        }
    }

    async function handleAccept(requestId) {
        try {
            await acceptFriendRequest(requestId);
            await loadData();
        } catch (err) {
            console.error(err);
        }
    }

    async function handleReject(requestId) {
        try {
            await rejectFriendRequest(requestId);
            setPendingRequests(prev => prev.filter(r => r.requestId !== requestId));
        } catch (err) {
            console.error(err);
        }
    }

    async function handleRemove(requestId) {
        if (!window.confirm('Remove this friend?')) return;
        try {
            await removeFriend(requestId);
            setFriends(prev => prev.filter(f => f.requestId !== requestId));
        } catch (err) {
            console.error(err);
        }
    }

    return (
        <div className="friends-page">
            <div className="page-header">
                <div>
                    <h1>Friends</h1>
                    <p>Connect with friends and compare streaks</p>
                </div>
            </div>

            {/* Add Friend */}
            <motion.div className="glass-card-static add-friend-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <h3><FiUserPlus size={18} /> Add Friend</h3>
                <form onSubmit={handleSendRequest} className="add-friend-form">
                    <input
                        className="input"
                        type="email"
                        placeholder="Enter friend's email address"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                    />
                    <button className="btn btn-primary" type="submit" disabled={sending}>
                        {sending ? 'Sending...' : 'Send Request'}
                    </button>
                </form>
                {message && <p className={`friend-message ${message.includes('sent') ? 'success' : 'error'}`}>{message}</p>}
            </motion.div>

            {/* Pending Requests */}
            {pendingRequests.length > 0 && (
                <motion.div className="glass-card-static friends-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <h3>Pending Requests ({pendingRequests.length})</h3>
                    <div className="friends-list">
                        {pendingRequests.map(req => (
                            <div key={req.requestId} className="friend-row">
                                <div className="friend-info">
                                    <img src={req.photoURL || `https://ui-avatars.com/api/?name=${req.name}&background=6C63FF&color=fff`} alt="" className="friend-avatar" />
                                    <div>
                                        <p className="friend-row-name">{req.name}</p>
                                        <p className="friend-row-email">{req.email}</p>
                                    </div>
                                </div>
                                <div className="friend-actions">
                                    <button className="btn btn-sm btn-success" onClick={() => handleAccept(req.requestId)}>
                                        <FiCheck size={14} /> Accept
                                    </button>
                                    <button className="btn btn-sm btn-outline" onClick={() => handleReject(req.requestId)}>
                                        <FiX size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Friends List */}
            <motion.div className="glass-card-static friends-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <h3><FiUsers size={18} /> Your Friends ({friends.length})</h3>
                {friends.length === 0 ? (
                    <div className="empty-state">
                        <span className="empty-icon">👋</span>
                        <p>No friends yet. Send a request to get started!</p>
                    </div>
                ) : (
                    <div className="friends-list">
                        <AnimatePresence>
                            {friends.map(friend => (
                                <motion.div key={friend.requestId} className="friend-row" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                    <div className="friend-info">
                                        <img src={friend.photoURL || `https://ui-avatars.com/api/?name=${friend.name}&background=6C63FF&color=fff`} alt="" className="friend-avatar" />
                                        <div>
                                            <p className="friend-row-name">{friend.name}</p>
                                            <p className="friend-row-email">{friend.email}</p>
                                        </div>
                                    </div>
                                    <button className="btn btn-sm btn-ghost" onClick={() => handleRemove(friend.requestId)}>
                                        <FiX size={14} />
                                    </button>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </motion.div>
        </div>
    );
}
