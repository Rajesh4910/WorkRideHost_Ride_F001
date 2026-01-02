import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  onSnapshot,
  Timestamp,
  orderBy,
  doc,
  updateDoc,
  getDoc,
  writeBatch,
  Query,
  QueryConstraint,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ChatMessage, ChatThread } from '../types/firebase';
import { NotificationService } from './NotificationService';

const MESSAGES_COLLECTION = 'messages';
const CHAT_THREADS_COLLECTION = 'chatThreads';

export class ChatService {
  /**
   * Create or get chat thread
   */
  static async createOrGetChatThread(
    rideRequestId: string,
    riderId: string,
    hostId: string
  ): Promise<string> {
    try {
      // Check if thread exists
      const q = query(
        collection(db, CHAT_THREADS_COLLECTION),
        where('rideRequestId', '==', rideRequestId)
      );

      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        return querySnapshot.docs[0].id;
      }

      // Create new thread
      const threadRef = await addDoc(collection(db, CHAT_THREADS_COLLECTION), {
        rideRequestId,
        riderId,
        hostId,
        unreadCount: 0,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      return threadRef.id;
    } catch (error) {
      console.error('Error creating/getting chat thread:', error);
      throw error;
    }
  }

  /**
   * Send a message
   */
  static async sendMessage(
    rideRequestId: string,
    senderId: string,
    senderName: string,
    senderPhoto: string | undefined,
    receiverId: string,
    receiverName: string,
    message: string
  ): Promise<string> {
    try {
      const messageRef = await addDoc(collection(db, MESSAGES_COLLECTION), {
        rideRequestId,
        senderId,
        senderName,
        senderPhoto,
        receiverId,
        message,
        timestamp: Timestamp.now(),
        isRead: false,
      });

      // Update chat thread
      const threadQuery = query(
        collection(db, CHAT_THREADS_COLLECTION),
        where('rideRequestId', '==', rideRequestId)
      );

      const threadSnapshot = await getDocs(threadQuery);
      if (!threadSnapshot.empty) {
        const threadRef = threadSnapshot.docs[0].ref;
        await updateDoc(threadRef, {
          lastMessage: message,
          lastMessageTime: Timestamp.now(),
          lastMessageSenderId: senderId,
          updatedAt: Timestamp.now(),
        });
      }

      // Send notification
      await NotificationService.sendNewMessageNotification(receiverId, {
        rideRequestId,
        senderName,
        senderPhoto,
        messagePreview: message.substring(0, 50),
      });

      return messageRef.id;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  /**
   * Get chat history for a ride request
   */
  static async getChatHistory(rideRequestId: string): Promise<ChatMessage[]> {
    try {
      const q = query(
        collection(db, MESSAGES_COLLECTION),
        where('rideRequestId', '==', rideRequestId),
        orderBy('timestamp', 'asc')
      );

      const querySnapshot = await getDocs(q);
      const messages: ChatMessage[] = [];

      querySnapshot.forEach((doc) => {
        messages.push({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate(),
        } as ChatMessage);
      });

      return messages;
    } catch (error) {
      console.error('Error getting chat history:', error);
      throw error;
    }
  }

  /**
   * Get user chat threads
   */
  static async getUserChatThreads(userId: string): Promise<ChatThread[]> {
    try {
      const riderQuery = query(
        collection(db, CHAT_THREADS_COLLECTION),
        where('riderId', '==', userId),
        orderBy('updatedAt', 'desc')
      );

      const hostQuery = query(
        collection(db, CHAT_THREADS_COLLECTION),
        where('hostId', '==', userId),
        orderBy('updatedAt', 'desc')
      );

      const [riderSnapshot, hostSnapshot] = await Promise.all([
        getDocs(riderQuery),
        getDocs(hostQuery),
      ]);

      const threads: ChatThread[] = [];
      const threadIds = new Set<string>();

      riderSnapshot.forEach((doc) => {
        const threadId = doc.id;
        if (!threadIds.has(threadId)) {
          threads.push({
            id: threadId,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate(),
            updatedAt: doc.data().updatedAt?.toDate(),
            lastMessageTime: doc.data().lastMessageTime?.toDate(),
          } as ChatThread);
          threadIds.add(threadId);
        }
      });

      hostSnapshot.forEach((doc) => {
        const threadId = doc.id;
        if (!threadIds.has(threadId)) {
          threads.push({
            id: threadId,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate(),
            updatedAt: doc.data().updatedAt?.toDate(),
            lastMessageTime: doc.data().lastMessageTime?.toDate(),
          } as ChatThread);
          threadIds.add(threadId);
        }
      });

      return threads.sort(
        (a, b) =>
          (b.updatedAt?.getTime() || 0) - (a.updatedAt?.getTime() || 0)
      );
    } catch (error) {
      console.error('Error getting user chat threads:', error);
      throw error;
    }
  }

  /**
   * Mark messages as read
   */
  static async markMessagesAsRead(
    rideRequestId: string,
    receiverId: string
  ): Promise<void> {
    try {
      const q = query(
        collection(db, MESSAGES_COLLECTION),
        where('rideRequestId', '==', rideRequestId),
        where('receiverId', '==', receiverId),
        where('isRead', '==', false)
      );

      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);

      querySnapshot.forEach((doc) => {
        batch.update(doc.ref, { isRead: true });
      });

      await batch.commit();
    } catch (error) {
      console.error('Error marking messages as read:', error);
      throw error;
    }
  }

  /**
   * Subscribe to chat messages (real-time)
   */
  static subscribeToChat(
    rideRequestId: string,
    callback: (messages: ChatMessage[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, MESSAGES_COLLECTION),
        where('rideRequestId', '==', rideRequestId),
        orderBy('timestamp', 'asc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const messages: ChatMessage[] = [];
        snapshot.forEach((doc) => {
          messages.push({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().timestamp?.toDate(),
          } as ChatMessage);
        });
        callback(messages);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to chat:', error);
      throw error;
    }
  }

  /**
   * Subscribe to user chat threads (real-time)
   */
  static subscribeToChatThreads(
    userId: string,
    callback: (threads: ChatThread[]) => void
  ): () => void {
    try {
      const riderQuery = query(
        collection(db, CHAT_THREADS_COLLECTION),
        where('riderId', '==', userId),
        orderBy('updatedAt', 'desc')
      );

      const hostQuery = query(
        collection(db, CHAT_THREADS_COLLECTION),
        where('hostId', '==', userId),
        orderBy('updatedAt', 'desc')
      );

      const unsubscribeRider = onSnapshot(riderQuery, (riderSnapshot) => {
        const hostUnsubscribe = onSnapshot(hostQuery, (hostSnapshot) => {
          const threads: ChatThread[] = [];
          const threadIds = new Set<string>();

          riderSnapshot.forEach((doc) => {
            const threadId = doc.id;
            if (!threadIds.has(threadId)) {
              threads.push({
                id: threadId,
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate(),
                updatedAt: doc.data().updatedAt?.toDate(),
                lastMessageTime: doc.data().lastMessageTime?.toDate(),
              } as ChatThread);
              threadIds.add(threadId);
            }
          });

          hostSnapshot.forEach((doc) => {
            const threadId = doc.id;
            if (!threadIds.has(threadId)) {
              threads.push({
                id: threadId,
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate(),
                updatedAt: doc.data().updatedAt?.toDate(),
                lastMessageTime: doc.data().lastMessageTime?.toDate(),
              } as ChatThread);
              threadIds.add(threadId);
            }
          });

          const sorted = threads.sort(
            (a, b) =>
              (b.updatedAt?.getTime() || 0) - (a.updatedAt?.getTime() || 0)
          );
          callback(sorted);
        });
      });

      return () => {
        unsubscribeRider();
      };
    } catch (error) {
      console.error('Error subscribing to chat threads:', error);
      throw error;
    }
  }
}
