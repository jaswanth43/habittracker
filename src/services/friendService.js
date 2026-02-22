import {
    collection, addDoc, getDocs, updateDoc, deleteDoc, doc,
    query, where, or, and, serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';

const friendsCol = collection(db, 'friends');

export async function sendFriendRequest(userId, friendEmail) {
    // Find user by email
    const usersQuery = query(collection(db, 'users'), where('email', '==', friendEmail));
    const usersSnap = await getDocs(usersQuery);

    if (usersSnap.empty) throw new Error('User not found');

    const friendUser = usersSnap.docs[0];
    const friendId = friendUser.id;

    if (friendId === userId) throw new Error('Cannot add yourself');

    // Check existing
    const existingQuery = query(
        friendsCol,
        where('userId', '==', userId),
        where('friendId', '==', friendId)
    );
    const existingSnap = await getDocs(existingQuery);
    if (!existingSnap.empty) throw new Error('Request already exists');

    // Check reverse
    const reverseQuery = query(
        friendsCol,
        where('userId', '==', friendId),
        where('friendId', '==', userId)
    );
    const reverseSnap = await getDocs(reverseQuery);
    if (!reverseSnap.empty) throw new Error('Request already exists');

    await addDoc(friendsCol, {
        userId,
        friendId,
        status: 'pending',
        createdAt: serverTimestamp()
    });

    return { friendId, friendName: friendUser.data().name };
}

export async function acceptFriendRequest(requestId) {
    await updateDoc(doc(db, 'friends', requestId), { status: 'accepted' });
}

export async function rejectFriendRequest(requestId) {
    await deleteDoc(doc(db, 'friends', requestId));
}

export async function getFriends(userId) {
    // Get accepted friends where user is either party
    const q1 = query(friendsCol, where('userId', '==', userId), where('status', '==', 'accepted'));
    const q2 = query(friendsCol, where('friendId', '==', userId), where('status', '==', 'accepted'));

    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);

    const friends = [];

    for (const d of snap1.docs) {
        const data = d.data();
        const friendDoc = await import('firebase/firestore').then(({ getDoc }) =>
            getDoc(doc(db, 'users', data.friendId))
        );
        if (friendDoc.exists()) {
            friends.push({ requestId: d.id, ...friendDoc.data(), friendDocId: data.friendId });
        }
    }

    for (const d of snap2.docs) {
        const data = d.data();
        const friendDoc = await import('firebase/firestore').then(({ getDoc }) =>
            getDoc(doc(db, 'users', data.userId))
        );
        if (friendDoc.exists()) {
            friends.push({ requestId: d.id, ...friendDoc.data(), friendDocId: data.userId });
        }
    }

    return friends;
}

export async function getPendingRequests(userId) {
    const q = query(friendsCol, where('friendId', '==', userId), where('status', '==', 'pending'));
    const snap = await getDocs(q);

    const requests = [];
    for (const d of snap.docs) {
        const data = d.data();
        const senderDoc = await import('firebase/firestore').then(({ getDoc }) =>
            getDoc(doc(db, 'users', data.userId))
        );
        if (senderDoc.exists()) {
            requests.push({ requestId: d.id, ...senderDoc.data(), senderId: data.userId });
        }
    }

    return requests;
}

export async function removeFriend(requestId) {
    await deleteDoc(doc(db, 'friends', requestId));
}
