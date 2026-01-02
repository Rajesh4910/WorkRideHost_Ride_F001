import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  onSnapshot,
  Timestamp,
  orderBy,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Notification, NotificationType } from '../types/firebase';

const NOTIFICATIONS_COLLECTION = 'notifications';

interface RideRequestNotificationData {
  rideRequestId: string;
  riderName: string;
  riderPhoto?: string;
  startLocation: string;
  endLocation: string;
  estimatedFare: number;
}

interface RideAcceptedNotificationData {
  rideRequestId: string;
  riderName: string;
  startLocation: string;
  endLocation: string;
}

interface RideDeclinedNotificationData {
  rideRequestId: string;
  reason: string;
}

interface RideCancelledNotificationData {
  rideRequestId: string;
  riderName: string;
  reason: string;
}

interface RideCompletedNotificationData {
  rideRequestId: string;
  finalFare: number;
  distance: number;
}

interface NewMessageNotificationData {
  rideRequestId: string;
  senderName: string;
  senderPhoto?: string;
  messagePreview: string;
}

export class NotificationService {
  /**
   * Send ride request notification to host
   */
  static async sendRideRequestNotification(
    hostId: string,
    data: RideRequestNotificationData
  ): Promise<void> {
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId: hostId,
        type: 'ride_request' as NotificationType,
        title: 'New Ride Request',
        message: `${data.riderName} requested a ride from ${data.startLocation} to ${data.endLocation}`,
        data,
        isRead: false,
        createdAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error sending ride request notification:', error);
      throw error;
    }
  }

  /**
   * Send ride accepted notification to rider
   */
  static async sendRideAcceptedNotification(
    riderId: string,
    data: RideAcceptedNotificationData
  ): Promise<void> {
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId: riderId,
        type: 'ride_accepted' as NotificationType,
        title: 'Ride Accepted',
        message: `Your ride request from ${data.startLocation} to ${data.endLocation} has been accepted`,
        data,
        isRead: false,
        createdAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error sending ride accepted notification:', error);
      throw error;
    }
  }

  /**
   * Send ride declined notification to rider
   */
  static async sendRideDeclinedNotification(
    riderId: string,
    data: RideDeclinedNotificationData
  ): Promise<void> {
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId: riderId,
        type: 'ride_declined' as NotificationType,
        title: 'Ride Request Declined',
        message: data.reason || 'Your ride request has been declined',
        data,
        isRead: false,
        createdAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error sending ride declined notification:', error);
      throw error;
    }
  }

  /**
   * Send ride cancelled notification to host
   */
  static async sendRideCancelledNotification(
    hostId: string,
    data: RideCancelledNotificationData
  ): Promise<void> {
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId: hostId,
        type: 'ride_cancelled' as NotificationType,
        title: 'Ride Cancelled',
        message: `${data.riderName}'s ride request has been cancelled. Reason: ${data.reason}`,
        data,
        isRead: false,
        createdAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error sending ride cancelled notification:', error);
      throw error;
    }
  }

  /**
   * Send ride completed notification to rider
   */
  static async sendRideCompletedNotification(
    riderId: string,
    data: RideCompletedNotificationData
  ): Promise<void> {
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId: riderId,
        type: 'ride_completed' as NotificationType,
        title: 'Ride Completed',
        message: `Your ride has been completed. Final fare: $${data.finalFare.toFixed(2)}`,
        data,
        isRead: false,
        createdAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error sending ride completed notification:', error);
      throw error;
    }
  }

  /**
   * Send new message notification
   */
  static async sendNewMessageNotification(
    userId: string,
    data: NewMessageNotificationData
  ): Promise<void> {
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId,
        type: 'new_message' as NotificationType,
        title: 'New Message',
        message: `${data.senderName}: ${data.messagePreview}`,
        data,
        isRead: false,
        createdAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error sending new message notification:', error);
      throw error;
    }
  }

  /**
   * Get user notifications
   */
  static async getUserNotifications(userId: string): Promise<Notification[]> {
    try {
      const q = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const notifications: Notification[] = [];

      querySnapshot.forEach((doc) => {
        notifications.push({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate(),
        } as Notification);
      });

      return notifications;
    } catch (error) {
      console.error('Error getting user notifications:', error);
      throw error;
    }
  }

  /**
   * Get unread notifications count
   */
  static async getUnreadCount(userId: string): Promise<number> {
    try {
      const q = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('userId', '==', userId),
        where('isRead', '==', false)
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.size;
    } catch (error) {
      console.error('Error getting unread count:', error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string): Promise<void> {
    try {
      const notificationRef = doc(db, NOTIFICATIONS_COLLECTION, notificationId);
      await updateDoc(notificationRef, { isRead: true });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  static async markAllAsRead(userId: string): Promise<void> {
    try {
      const q = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('userId', '==', userId),
        where('isRead', '==', false)
      );

      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);

      querySnapshot.forEach((doc) => {
        batch.update(doc.ref, { isRead: true });
      });

      await batch.commit();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Delete notification
   */
  static async deleteNotification(notificationId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, NOTIFICATIONS_COLLECTION, notificationId));
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }

  /**
   * Subscribe to user notifications (real-time)
   */
  static subscribeToNotifications(
    userId: string,
    callback: (notifications: Notification[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const notifications: Notification[] = [];
        snapshot.forEach((doc) => {
          notifications.push({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate(),
          } as Notification);
        });
        callback(notifications);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to notifications:', error);
      throw error;
    }
  }

  /**
   * Subscribe to unread count (real-time)
   */
  static subscribeToUnreadCount(
    userId: string,
    callback: (count: number) => void
  ): () => void {
    try {
      const q = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('userId', '==', userId),
        where('isRead', '==', false)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        callback(snapshot.size);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to unread count:', error);
      throw error;
    }
  }
}
