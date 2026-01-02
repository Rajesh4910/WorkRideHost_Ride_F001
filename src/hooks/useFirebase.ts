import { useEffect, useState, useCallback } from 'react';
import { RideRequestService } from '../services/RideRequestServiceNew';
import { NotificationService } from '../services/NotificationServiceNew';
import { ChatService } from '../services/ChatServiceNew';
import { PhotoService } from '../services/PhotoServiceNew';
import { RideRequest, Notification, ChatMessage, Photo } from '../types/firebase';

/**
 * Hook to get pending ride requests for a host
 */
export function useHostPendingRides(hostId: string) {
  const [rides, setRides] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hostId) return;

    const unsubscribe = RideRequestService.subscribeToHostPendingRides(
      hostId,
      (ridesList) => {
        setRides(ridesList);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [hostId]);

  return { rides, loading, error };
}

/**
 * Hook to get rider's ride requests
 */
export function useRiderRides(riderId: string) {
  const [rides, setRides] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!riderId) return;

    const unsubscribe = RideRequestService.subscribeToRiderRides(
      riderId,
      (ridesList) => {
        setRides(ridesList);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [riderId]);

  return { rides, loading, error };
}

/**
 * Hook to get user notifications
 */
export function useUserNotifications(userId: string) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const unsubscribe = NotificationService.subscribeToNotifications(
      userId,
      (notificationsList) => {
        setNotifications(notificationsList);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    const unsubscribe = NotificationService.subscribeToUnreadCount(
      userId,
      (count) => {
        setUnreadCount(count);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      await NotificationService.markAsRead(notificationId);
    },
    []
  );

  const markAllAsRead = useCallback(
    async () => {
      await NotificationService.markAllAsRead(userId);
    },
    [userId]
  );

  return { notifications, unreadCount, loading, markAsRead, markAllAsRead };
}

/**
 * Hook to get chat messages for a ride
 */
export function useChatMessages(rideRequestId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!rideRequestId) return;

    const unsubscribe = ChatService.subscribeToChat(
      rideRequestId,
      (messagesList) => {
        setMessages(messagesList);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [rideRequestId]);

  return { messages, loading };
}

/**
 * Hook to get chat threads for a user
 */
export function useChatThreads(userId: string) {
  const [threads, setThreads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const unsubscribe = ChatService.subscribeToChatThreads(
      userId,
      (threadsList) => {
        setThreads(threadsList);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  return { threads, loading };
}

/**
 * Hook to get photos for a ride
 */
export function useRidePhotos(rideRequestId: string) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!rideRequestId) return;

    const unsubscribe = PhotoService.subscribeToRidePhotos(
      rideRequestId,
      (photosList) => {
        setPhotos(photosList);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [rideRequestId]);

  return { photos, loading };
}

/**
 * Hook to handle ride request acceptance
 */
export function useAcceptRideRequest() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = useCallback(async (rideRequestId: string) => {
    setLoading(true);
    setError(null);
    try {
      await RideRequestService.acceptRideRequest(rideRequestId);
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { accept, loading, error };
}

/**
 * Hook to handle ride request declination
 */
export function useDeclineRideRequest() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const decline = useCallback(async (rideRequestId: string, reason?: string) => {
    setLoading(true);
    setError(null);
    try {
      await RideRequestService.declineRideRequest(rideRequestId, reason);
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { decline, loading, error };
}

/**
 * Hook to handle ride cancellation
 */
export function useCancelRide() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancel = useCallback(async (rideRequestId: string, reason?: string) => {
    setLoading(true);
    setError(null);
    try {
      await RideRequestService.cancelRideRequest(rideRequestId, reason);
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { cancel, loading, error };
}

/**
 * Hook to handle sending a message
 */
export function useSendMessage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = useCallback(
    async (
      rideRequestId: string,
      senderId: string,
      senderName: string,
      senderPhoto: string | undefined,
      receiverId: string,
      receiverName: string,
      message: string
    ) => {
      setLoading(true);
      setError(null);
      try {
        await ChatService.sendMessage(
          rideRequestId,
          senderId,
          senderName,
          senderPhoto,
          receiverId,
          receiverName,
          message
        );
      } catch (err: any) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { send, loading, error };
}

/**
 * Hook to handle uploading a photo
 */
export function useUploadPhoto() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadFromURI = useCallback(
    async (
      userId: string,
      userType: 'rider' | 'host',
      rideRequestId: string,
      photoUri: string,
      latitude?: number,
      longitude?: number
    ) => {
      setLoading(true);
      setError(null);
      try {
        const photo = await PhotoService.uploadPhotoFromURI(
          userId,
          userType,
          rideRequestId,
          photoUri,
          latitude,
          longitude
        );
        return photo;
      } catch (err: any) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const uploadFromBlob = useCallback(
    async (
      userId: string,
      userType: 'rider' | 'host',
      rideRequestId: string,
      blob: Blob,
      latitude?: number,
      longitude?: number
    ) => {
      setLoading(true);
      setError(null);
      try {
        const photo = await PhotoService.uploadPhotoFromBlob(
          userId,
          userType,
          rideRequestId,
          blob,
          latitude,
          longitude
        );
        return photo;
      } catch (err: any) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { uploadFromURI, uploadFromBlob, loading, error };
}
