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
  getDoc,
  QueryConstraint,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from './firebase.config';
import { RideRequest, RideStatusUpdate } from '../types/firebase.types';
import { NotificationService } from './NotificationService';

export class RideRequestService {
  private static instance: RideRequestService;

  private constructor() {}

  public static getInstance(): RideRequestService {
    if (!RideRequestService.instance) {
      RideRequestService.instance = new RideRequestService();
    }
    return RideRequestService.instance;
  }

  /**
   * Create a new ride request
   */
  async createRideRequest(rideRequest: Omit<RideRequest, 'id' | 'createdAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'rideRequests'), {
        ...rideRequest,
        status: 'pending',
        createdAt: Timestamp.now(),
      });

      // Notify host about new ride request
      await NotificationService.getInstance().sendRideRequestNotification(
        rideRequest.hostId || 'all_hosts',
        {
          riderId: rideRequest.riderId,
          riderName: rideRequest.riderName,
          rideRequestId: docRef.id,
          pickupAddress: rideRequest.pickupLocation.address,
          dropAddress: rideRequest.dropLocation.address,
          fare: rideRequest.fare,
        }
      );

      return docRef.id;
    } catch (error) {
      console.error('Error creating ride request:', error);
      throw error;
    }
  }

  /**
   * Get ride requests for a host
   */
  async getHostRideRequests(
    hostId: string,
    statusFilter?: RideRequest['status'][]
  ): Promise<RideRequest[]> {
    try {
      let constraints: QueryConstraint[] = [where('hostId', '==', hostId)];

      if (statusFilter && statusFilter.length > 0) {
        constraints.push(where('status', 'in', statusFilter));
      }

      constraints.push(orderBy('createdAt', 'desc'));

      const q = query(collection(db, 'rideRequests'), ...constraints);
      const snapshot = await getDocs(q);

      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toMillis() || Date.now(),
      } as RideRequest));
    } catch (error) {
      console.error('Error getting host ride requests:', error);
      throw error;
    }
  }

  /**
   * Get ride requests for a rider
   */
  async getRiderRideRequests(
    riderId: string,
    statusFilter?: RideRequest['status'][]
  ): Promise<RideRequest[]> {
    try {
      let constraints: QueryConstraint[] = [where('riderId', '==', riderId)];

      if (statusFilter && statusFilter.length > 0) {
        constraints.push(where('status', 'in', statusFilter));
      }

      constraints.push(orderBy('createdAt', 'desc'));

      const q = query(collection(db, 'rideRequests'), ...constraints);
      const snapshot = await getDocs(q);

      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toMillis() || Date.now(),
      } as RideRequest));
    } catch (error) {
      console.error('Error getting rider ride requests:', error);
      throw error;
    }
  }

  /**
   * Get single ride request
   */
  async getRideRequest(requestId: string): Promise<RideRequest | null> {
    try {
      const docRef = doc(db, 'rideRequests', requestId);
      const snapshot = await getDoc(docRef);

      if (!snapshot.exists()) {
        return null;
      }

      return {
        id: snapshot.id,
        ...snapshot.data(),
        createdAt: snapshot.data().createdAt?.toMillis() || Date.now(),
      } as RideRequest;
    } catch (error) {
      console.error('Error getting ride request:', error);
      throw error;
    }
  }

  /**
   * Accept ride request (Host action)
   */
  async acceptRideRequest(requestId: string, hostId: string): Promise<void> {
    try {
      const docRef = doc(db, 'rideRequests', requestId);
      const rideRequest = await this.getRideRequest(requestId);

      if (!rideRequest) {
        throw new Error('Ride request not found');
      }

      await updateDoc(docRef, {
        status: 'accepted',
        hostId: hostId,
        acceptedAt: Timestamp.now(),
      });

      // Notify rider about acceptance
      await NotificationService.getInstance().sendRideAcceptedNotification(
        rideRequest.riderId,
        {
          rideRequestId: requestId,
          hostName: rideRequest.hostName,
          hostPhone: rideRequest.hostPhone,
        }
      );
    } catch (error) {
      console.error('Error accepting ride request:', error);
      throw error;
    }
  }

  /**
   * Decline ride request (Host action)
   */
  async declineRideRequest(requestId: string, reason?: string): Promise<void> {
    try {
      const docRef = doc(db, 'rideRequests', requestId);
      const rideRequest = await this.getRideRequest(requestId);

      if (!rideRequest) {
        throw new Error('Ride request not found');
      }

      await updateDoc(docRef, {
        status: 'declined',
        declinedAt: Timestamp.now(),
        declineReason: reason || 'No reason provided',
      });

      // Notify rider about decline
      await NotificationService.getInstance().sendRideDeclinedNotification(
        rideRequest.riderId,
        {
          rideRequestId: requestId,
        }
      );
    } catch (error) {
      console.error('Error declining ride request:', error);
      throw error;
    }
  }

  /**
   * Cancel ride request (Rider action)
   */
  async cancelRideRequest(requestId: string, reason?: string): Promise<void> {
    try {
      const docRef = doc(db, 'rideRequests', requestId);
      const rideRequest = await this.getRideRequest(requestId);

      if (!rideRequest) {
        throw new Error('Ride request not found');
      }

      await updateDoc(docRef, {
        status: 'cancelled',
        cancelledAt: Timestamp.now(),
        cancellationReason: reason || 'User cancelled',
      });

      // Notify host about cancellation if ride was accepted
      if (rideRequest.hostId) {
        await NotificationService.getInstance().sendRideCancelledNotification(
          rideRequest.hostId,
          {
            rideRequestId: requestId,
            riderName: rideRequest.riderName,
          }
        );
      }
    } catch (error) {
      console.error('Error cancelling ride request:', error);
      throw error;
    }
  }

  /**
   * Mark ride as completed
   */
  async completeRideRequest(requestId: string, rating?: number): Promise<void> {
    try {
      const docRef = doc(db, 'rideRequests', requestId);

      await updateDoc(docRef, {
        status: 'completed',
        completedAt: Timestamp.now(),
        rating: rating || null,
      });
    } catch (error) {
      console.error('Error completing ride request:', error);
      throw error;
    }
  }

  /**
   * Subscribe to ride requests for host (real-time)
   */
  subscribeToHostRideRequests(
    hostId: string,
    callback: (requests: RideRequest[]) => void,
    statusFilter?: RideRequest['status'][]
  ): () => void {
    try {
      let constraints: QueryConstraint[] = [where('hostId', '==', hostId)];

      if (statusFilter && statusFilter.length > 0) {
        constraints.push(where('status', 'in', statusFilter));
      }

      constraints.push(orderBy('createdAt', 'desc'));

      const q = query(collection(db, 'rideRequests'), ...constraints);

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const requests = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toMillis() || Date.now(),
        } as RideRequest));
        callback(requests);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to host ride requests:', error);
      throw error;
    }
  }

  /**
   * Subscribe to ride requests for rider (real-time)
   */
  subscribeToRiderRideRequests(
    riderId: string,
    callback: (requests: RideRequest[]) => void,
    statusFilter?: RideRequest['status'][]
  ): () => void {
    try {
      let constraints: QueryConstraint[] = [where('riderId', '==', riderId)];

      if (statusFilter && statusFilter.length > 0) {
        constraints.push(where('status', 'in', statusFilter));
      }

      constraints.push(orderBy('createdAt', 'desc'));

      const q = query(collection(db, 'rideRequests'), ...constraints);

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const requests = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toMillis() || Date.now(),
        } as RideRequest));
        callback(requests);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to rider ride requests:', error);
      throw error;
    }
  }

  /**
   * Subscribe to single ride request (real-time)
   */
  subscribeToRideRequest(
    requestId: string,
    callback: (request: RideRequest | null) => void
  ): () => void {
    try {
      const docRef = doc(db, 'rideRequests', requestId);

      const unsubscribe = onSnapshot(docRef, (snapshot) => {
        if (snapshot.exists()) {
          const request = {
            id: snapshot.id,
            ...snapshot.data(),
            createdAt: snapshot.data().createdAt?.toMillis() || Date.now(),
          } as RideRequest;
          callback(request);
        } else {
          callback(null);
        }
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to ride request:', error);
      throw error;
    }
  }
}
