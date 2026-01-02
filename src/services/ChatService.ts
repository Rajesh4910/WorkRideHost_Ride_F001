import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  Timestamp,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from './firebase.config';
import { Conversation, Message } from '../types/firebase.types';
import { NotificationService } from './NotificationService';

export class ChatService {
  private static instance: ChatService;
  private notificationService = NotificationService.getInstance();

  private constructor() {}

  public static getInstance(): ChatService {
    if (!ChatService.instance) {
      ChatService.instance = new ChatService();
    }
    return ChatService.instance;
  }

  /**
   * Create a new conversation between rider and host
   */
  async createConversation(
    rideRequestId: string,
    riderId: string,
    hostId: string,
    initiatorId: string,
    initiatorName: string
  ): Promise<Conversation> {
    try {
      // Check if conversation already exists
      const existing = await this.getConversationByRideRequest(rideRequestId);
      if (existing) {
        return existing;
      }

      const conversationRef = await addDoc(collection(db, 'conversations'), {
        rideRequestId,
        riderId,
        hostId,
        createdAt: Timestamp.now(),
        lastMessageAt: Timestamp.now(),
        lastMessagePreview: 'Conversation started',
        participants: [riderId, hostId],
      });

      // Send notification to recipient
      const recipientId = initiatorId === riderId ? hostId : riderId;
      await this.notificationService.sendChatInitiatedNotification(recipientId, {
        conversationId: conversationRef.id,
        initiatorName,
        rideRequestId,
      });

      return {
        id: conversationRef.id,
        rideRequestId,
        riderId,
        hostId,
        createdAt: Date.now(),
        lastMessageAt: Date.now(),
        lastMessagePreview: 'Conversation started',
        participants: [riderId, hostId],
      } as Conversation;
    } catch (error) {
      console.error('Error creating conversation:', error);
      throw error;
    }
  }

  /**
   * Get conversation by ride request ID
   */
  async getConversationByRideRequest(rideRequestId: string): Promise<Conversation | null> {
    try {
      const q = query(
        collection(db, 'conversations'),
        where('rideRequestId', '==', rideRequestId)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return null;
      }

      const doc = snapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toMillis() || Date.now(),
        lastMessageAt: doc.data().lastMessageAt?.toMillis() || Date.now(),
      } as Conversation;
    } catch (error) {
      console.error('Error getting conversation:', error);
      throw error;
    }
  }

  /**
   * Get conversation by ID
   */
  async getConversation(conversationId: string): Promise<Conversation | null> {
    try {
      const docRef = doc(db, 'conversations', conversationId);
      const docSnapshot = await getDocs(collection(db, 'conversations'));
      
      for (const document of docSnapshot.docs) {
        if (document.id === conversationId) {
          return {
            id: document.id,
            ...document.data(),
            createdAt: document.data().createdAt?.toMillis() || Date.now(),
            lastMessageAt: document.data().lastMessageAt?.toMillis() || Date.now(),
          } as Conversation;
        }
      }
      return null;
    } catch (error) {
      console.error('Error getting conversation:', error);
      throw error;
    }
  }

  /**
   * Send a message in a conversation
   */
  async sendMessage(
    conversationId: string,
    senderId: string,
    senderName: string,
    text: string,
    rideRequestId: string
  ): Promise<Message> {
    try {
      // Create message
      const messageRef = await addDoc(
        collection(db, 'conversations', conversationId, 'messages'),
        {
          senderId,
          senderName,
          text,
          timestamp: Timestamp.now(),
          read: false,
        }
      );

      // Update conversation's last message
      const conversationRef = doc(db, 'conversations', conversationId);
      await updateDoc(conversationRef, {
        lastMessageAt: Timestamp.now(),
        lastMessagePreview: text.length > 50 ? text.substring(0, 50) + '...' : text,
      });

      // Get conversation to find recipient
      const conversation = await this.getConversation(conversationId);
      if (conversation) {
        const recipientId = conversation.riderId === senderId ? conversation.hostId : conversation.riderId;
        
        // Send notification
        await this.notificationService.sendNewMessageNotification(recipientId, {
          conversationId,
          senderName,
          messagePreview: text.length > 50 ? text.substring(0, 50) + '...' : text,
          rideRequestId,
        });
      }

      return {
        id: messageRef.id,
        senderId,
        senderName,
        text,
        timestamp: Date.now(),
        read: false,
      } as Message;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  /**
   * Get messages for a conversation (with pagination)
   */
  async getMessages(
    conversationId: string,
    pageSize: number = 50,
    startAfter?: Timestamp
  ): Promise<Message[]> {
    try {
      let q;
      if (startAfter) {
        q = query(
          collection(db, 'conversations', conversationId, 'messages'),
          orderBy('timestamp', 'desc'),
          limit(pageSize)
        );
      } else {
        q = query(
          collection(db, 'conversations', conversationId, 'messages'),
          orderBy('timestamp', 'desc'),
          limit(pageSize)
        );
      }

      const snapshot = await getDocs(q);
      return snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toMillis() || Date.now(),
        } as Message))
        .reverse(); // Reverse to show oldest first
    } catch (error) {
      console.error('Error getting messages:', error);
      throw error;
    }
  }

  /**
   * Mark message as read
   */
  async markMessageAsRead(conversationId: string, messageId: string): Promise<void> {
    try {
      const messageRef = doc(db, 'conversations', conversationId, 'messages', messageId);
      await updateDoc(messageRef, {
        read: true,
      });
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  }

  /**
   * Mark all messages in conversation as read
   */
  async markAllMessagesAsRead(conversationId: string): Promise<void> {
    try {
      const q = query(
        collection(db, 'conversations', conversationId, 'messages'),
        where('read', '==', false)
      );

      const snapshot = await getDocs(q);
      const batch = [];

      snapshot.docs.forEach((document) => {
        batch.push(updateDoc(document.ref, { read: true }));
      });

      await Promise.all(batch);
    } catch (error) {
      console.error('Error marking all messages as read:', error);
    }
  }

  /**
   * Get conversations for user
   */
  async getUserConversations(userId: string): Promise<Conversation[]> {
    try {
      const q = query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', userId),
        orderBy('lastMessageAt', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((document) => ({
        id: document.id,
        ...document.data(),
        createdAt: document.data().createdAt?.toMillis() || Date.now(),
        lastMessageAt: document.data().lastMessageAt?.toMillis() || Date.now(),
      } as Conversation));
    } catch (error) {
      console.error('Error getting user conversations:', error);
      throw error;
    }
  }

  /**
   * Subscribe to messages in a conversation (real-time)
   */
  subscribeToMessages(
    conversationId: string,
    callback: (messages: Message[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, 'conversations', conversationId, 'messages'),
        orderBy('timestamp', 'asc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
          timestamp: document.data().timestamp?.toMillis() || Date.now(),
        } as Message));
        callback(messages);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to messages:', error);
      throw error;
    }
  }

  /**
   * Subscribe to user conversations (real-time)
   */
  subscribeToConversations(
    userId: string,
    callback: (conversations: Conversation[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', userId),
        orderBy('lastMessageAt', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const conversations = snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
          createdAt: document.data().createdAt?.toMillis() || Date.now(),
          lastMessageAt: document.data().lastMessageAt?.toMillis() || Date.now(),
        } as Conversation));
        callback(conversations);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to conversations:', error);
      throw error;
    }
  }

  /**
   * Get unread message count for user
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const conversations = await this.getUserConversations(userId);
      let totalUnread = 0;

      for (const conversation of conversations) {
        const q = query(
          collection(db, 'conversations', conversation.id, 'messages'),
          where('read', '==', false),
          where('senderId', '!=', userId)
        );

        const snapshot = await getDocs(q);
        totalUnread += snapshot.size;
      }

      return totalUnread;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }
}

export default ChatService;
