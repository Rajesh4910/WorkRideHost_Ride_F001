import {
  collection,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  getDocs,
  onSnapshot,
  Timestamp,
  deleteDoc,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from './firebase.config';
import { Notification } from '../types/firebase.types';

export class NotificationService {
  private static instance: NotificationService;

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Send ride request notification to host
   */
  async sendRideRequestNotification(
    hostId: string,
    data: {
      riderId: string;
      riderName: string;
      rideRequestId: string;
      pickupAddress: string;
      dropAddress: string;
      fare: number;
    }
  ): Promise<void> {
    try {
      await addDoc(collection(db, 'notifications', hostId, 'notifications'), {
        type: 'ride_request',
        userId: hostId,
        fromUserId: data.riderId,
        fromUserName: data.riderName,
        title: 'New Ride Request',
        message: `${data.riderName} requested a ride from ${data.pickupAddress} to ${data.dropAddress}`,
        timestamp: Timestamp.now(),
        read: false,
        actionData: {
          rideRequestId: data.rideRequestId,
          fare: data.fare,
        },
      });
    } catch (error) {
      console.error('Error sending ride request notification:', error);
    }
  }

  /**
   * Send ride accepted notification to rider
   */
  async sendRideAcceptedNotification(
    riderId: string,
    data: {
      rideRequestId: string;
      hostName: string;
      hostPhone: string;
    }
  ): Promise<void> {
    try {
      await addDoc(collection(db, 'notifications', riderId, 'notifications'), {
        type: 'ride_accepted',
        userId: riderId,
        fromUserId: 'system',
        fromUserName: data.hostName,
        title: 'Ride Accepted',
        message: `${data.hostName} accepted your ride request. Contact: ${data.hostPhone}`,
        timestamp: Timestamp.now(),
        read: false,
        actionData: {
          rideRequestId: data.rideRequestId,
          hostPhone: data.hostPhone,
        },
      });
    } catch (error) {
      console.error('Error sending ride accepted notification:', error);
    }
  }

  /**
   * Send ride declined notification to rider
   */
  async sendRideDeclinedNotification(
    riderId: string,
    data: {
      rideRequestId: string;
    }
  ): Promise<void> {
    try {
      await addDoc(collection(db, 'notifications', riderId, 'notifications'), {
        type: 'ride_declined',
        userId: riderId,
        fromUserId: 'system',
        fromUserName: 'WorkRide',
        title: 'Ride Declined',
        message: 'Your ride request was declined. Try requesting again.',
        timestamp: Timestamp.now(),
        read: false,
        actionData: {
          rideRequestId: data.rideRequestId,
        },
      });
    } catch (error) {
      console.error('Error sending ride declined notification:', error);
    }
  }

  /**
   * Send ride cancelled notification to host
   */
  async sendRideCancelledNotification(
    hostId: string,
    data: {
      rideRequestId: string;
      riderName: string;
    }
  ): Promise<void> {
    try {
      await addDoc(collection(db, 'notifications', hostId, 'notifications'), {
        type: 'ride_cancelled',
        userId: hostId,
        fromUserId: 'system',
        fromUserName: data.riderName,
        title: 'Ride Cancelled',
        message: `${data.riderName} cancelled the ride request`,
        timestamp: Timestamp.now(),
        read: false,
        actionData: {
          rideRequestId: data.rideRequestId,
        },
      });
    } catch (error) {
      console.error('Error sending ride cancelled notification:', error);
    }
  }

  /**
   * Send new message notification
   */
  async sendNewMessageNotification(
    recipientId: string,
    data: {
      conversationId: string;
      senderName: string;
      messagePreview: string;
      rideRequestId: string;
    }
  ): Promise<void> {
    try {
      await addDoc(collection(db, 'notifications', recipientId, 'notifications'), {
        type: 'new_message',
        userId: recipientId,
        fromUserId: 'system',
        fromUserName: data.senderName,
        title: 'New Message',
        message: data.messagePreview,
        timestamp: Timestamp.now(),
        read: false,
        actionData: {
          conversationId: data.conversationId,
          rideRequestId: data.rideRequestId,
        },
      });
    } catch (error) {
      console.error('Error sending new message notification:', error);
    }
  }

  /**
   * Send chat initiated notification
   */
  async sendChatInitiatedNotification(
    recipientId: string,
    data: {
      conversationId: string;
      initiatorName: string;
      rideRequestId: string;
    }
  ): Promise<void> {
    try {
      await addDoc(collection(db, 'notifications', recipientId, 'notifications'), {
        type: 'chat_initiated',
        userId: recipientId,
        fromUserId: 'system',
        fromUserName: data.initiatorName,
        title: 'Chat Started',
        message: `${data.initiatorName} started a conversation with you`,
        timestamp: Timestamp.now(),
        read: false,
        actionData: {
          conversationId: data.conversationId,
          rideRequestId: data.rideRequestId,
        },
      });
    } catch (error) {
      console.error('Error sending chat initiated notification:', error);
    }
  }

  /**
   * Get notifications for user
   */
  async getUserNotifications(userId: string, limitCount: number = 50): Promise<Notification[]> {
    try {
      const q = query(
        collection(db, 'notifications', userId, 'notifications'),
        orderBy('timestamp', 'desc'),
        limit(limitCount)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toMillis() || Date.now(),
      } as Notification));
    } catch (error) {
      console.error('Error getting user notifications:', error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(userId: string, notificationId: string): Promise<void> {
    try {
      const docRef = doc(db, 'notifications', userId, 'notifications', notificationId);
      await updateDoc(docRef, {
        read: true,
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(userId: string, notificationId: string): Promise<void> {
    try {
      const docRef = doc(db, 'notifications', userId, 'notifications', notificationId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  }

  /**
   * Subscribe to user notifications (real-time)
   */
  subscribeToNotifications(
    userId: string,
    callback: (notifications: Notification[]) => void,
    unreadOnly: boolean = false
  ): () => void {
    try {
      let constraints = [];

      if (unreadOnly) {
        constraints.push(where('read', '==', false));
      }

      constraints.push(orderBy('timestamp', 'desc'));

      const q = query(
        collection(db, 'notifications', userId, 'notifications'),
        ...constraints
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const notifications = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toMillis() || Date.now(),
        } as Notification));
        callback(notifications);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to notifications:', error);
      throw error;
    }
  }

  /**
   * Get unread notification count
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const q = query(
        collection(db, 'notifications', userId, 'notifications'),
        where('read', '==', false)
      );

      const snapshot = await getDocs(q);
      return snapshot.size;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId: string): Promise<void> {
    try {
      const q = query(
        collection(db, 'notifications', userId, 'notifications'),
        where('read', '==', false)
      );

      const snapshot = await getDocs(q);
      const batch = [];

      snapshot.docs.forEach((doc) => {
        batch.push(updateDoc(doc.ref, { read: true }));
      });

      await Promise.all(batch);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  }
}

// Export for usage
export default NotificationService;
