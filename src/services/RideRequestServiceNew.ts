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
  getDoc,
  limit,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { RideRequest, RideStatus } from '../types/firebase';
import { NotificationService } from './NotificationService';

const RIDES_COLLECTION = 'rideRequests';

export class RideRequestService {
  /**
   * Create a ride request
   */
  static async createRideRequest(
    riderId: string,
    riderName: string,
    riderPhoto: string | undefined,
    hostId: string,
    startLocation: string,
    endLocation: string,
    startLatitude: number,
    startLongitude: number,
    endLatitude: number,
    endLongitude: number,
    distance: number,
    estimatedFare: number,
    rideDate: Date
  ): Promise<RideRequest> {
    try {
      const rideRequestRef = await addDoc(collection(db, RIDES_COLLECTION), {
        riderId,
        riderName,
        riderPhoto,
        hostId,
        startLocation,
        endLocation,
        startLatitude,
        startLongitude,
        endLatitude,
        endLongitude,
        distance,
        estimatedFare,
        rideDate: Timestamp.fromDate(rideDate),
        status: 'pending' as RideStatus,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      // Send notification to host
      await NotificationService.sendRideRequestNotification(hostId, {
        rideRequestId: rideRequestRef.id,
        riderName,
        riderPhoto,
        startLocation,
        endLocation,
        estimatedFare,
      });

      return {
        id: rideRequestRef.id,
        riderId,
        riderName,
        riderPhoto,
        hostId,
        startLocation,
        endLocation,
        startLatitude,
        startLongitude,
        endLatitude,
        endLongitude,
        distance,
        estimatedFare,
        rideDate,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } catch (error) {
      console.error('Error creating ride request:', error);
      throw error;
    }
  }

  /**
   * Get ride requests for a host
   */
  static async getHostRideRequests(
    hostId: string,
    status?: RideStatus
  ): Promise<RideRequest[]> {
    try {
      let q;
      if (status) {
        q = query(
          collection(db, RIDES_COLLECTION),
          where('hostId', '==', hostId),
          where('status', '==', status),
          orderBy('createdAt', 'desc')
        );
      } else {
        q = query(
          collection(db, RIDES_COLLECTION),
          where('hostId', '==', hostId),
          orderBy('createdAt', 'desc')
        );
      }

      const querySnapshot = await getDocs(q);
      const rides: RideRequest[] = [];

      querySnapshot.forEach((doc) => {
        rides.push({
          id: doc.id,
          ...doc.data(),
          rideDate: doc.data().rideDate?.toDate(),
          createdAt: doc.data().createdAt?.toDate(),
          updatedAt: doc.data().updatedAt?.toDate(),
        } as RideRequest);
      });

      return rides;
    } catch (error) {
      console.error('Error getting host ride requests:', error);
      throw error;
    }
  }

  /**
   * Get ride requests from a rider
   */
  static async getRiderRideRequests(
    riderId: string,
    status?: RideStatus
  ): Promise<RideRequest[]> {
    try {
      let q;
      if (status) {
        q = query(
          collection(db, RIDES_COLLECTION),
          where('riderId', '==', riderId),
          where('status', '==', status),
          orderBy('createdAt', 'desc')
        );
      } else {
        q = query(
          collection(db, RIDES_COLLECTION),
          where('riderId', '==', riderId),
          orderBy('createdAt', 'desc')
        );
      }

      const querySnapshot = await getDocs(q);
      const rides: RideRequest[] = [];

      querySnapshot.forEach((doc) => {
        rides.push({
          id: doc.id,
          ...doc.data(),
          rideDate: doc.data().rideDate?.toDate(),
          createdAt: doc.data().createdAt?.toDate(),
          updatedAt: doc.data().updatedAt?.toDate(),
        } as RideRequest);
      });

      return rides;
    } catch (error) {
      console.error('Error getting rider ride requests:', error);
      throw error;
    }
  }

  /**
   * Accept a ride request
   */
  static async acceptRideRequest(rideRequestId: string): Promise<void> {
    try {
      const rideRef = doc(db, RIDES_COLLECTION, rideRequestId);
      const rideDoc = await getDoc(rideRef);
      const rideData = rideDoc.data() as RideRequest;

      await updateDoc(rideRef, {
        status: 'accepted',
        updatedAt: Timestamp.now(),
      });

      // Send notification to rider
      await NotificationService.sendRideAcceptedNotification(
        rideData.riderId,
        {
          rideRequestId,
          riderName: rideData.riderName,
          startLocation: rideData.startLocation,
          endLocation: rideData.endLocation,
        }
      );
    } catch (error) {
      console.error('Error accepting ride request:', error);
      throw error;
    }
  }

  /**
   * Decline a ride request
   */
  static async declineRideRequest(
    rideRequestId: string,
    reason?: string
  ): Promise<void> {
    try {
      const rideRef = doc(db, RIDES_COLLECTION, rideRequestId);
      const rideDoc = await getDoc(rideRef);
      const rideData = rideDoc.data() as RideRequest;

      await updateDoc(rideRef, {
        status: 'declined',
        declineReason: reason || 'Host declined the request',
        updatedAt: Timestamp.now(),
      });

      // Send notification to rider
      await NotificationService.sendRideDeclinedNotification(
        rideData.riderId,
        {
          rideRequestId,
          reason: reason || 'Host declined your ride request',
        }
      );
    } catch (error) {
      console.error('Error declining ride request:', error);
      throw error;
    }
  }

  /**
   * Cancel a ride request
   */
  static async cancelRideRequest(
    rideRequestId: string,
    reason?: string
  ): Promise<void> {
    try {
      const rideRef = doc(db, RIDES_COLLECTION, rideRequestId);
      const rideDoc = await getDoc(rideRef);
      const rideData = rideDoc.data() as RideRequest;

      await updateDoc(rideRef, {
        status: 'cancelled',
        cancellationReason: reason || 'Rider cancelled the request',
        updatedAt: Timestamp.now(),
      });

      // Send notification to host
      await NotificationService.sendRideCancelledNotification(
        rideData.hostId,
        {
          rideRequestId,
          riderName: rideData.riderName,
          reason: reason || 'Rider cancelled the ride request',
        }
      );
    } catch (error) {
      console.error('Error cancelling ride request:', error);
      throw error;
    }
  }

  /**
   * Complete a ride
   */
  static async completeRide(
    rideRequestId: string,
    finalFare: number
  ): Promise<void> {
    try {
      const rideRef = doc(db, RIDES_COLLECTION, rideRequestId);
      const rideDoc = await getDoc(rideRef);
      const rideData = rideDoc.data() as RideRequest;

      await updateDoc(rideRef, {
        status: 'completed',
        finalFare,
        completedAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      // Send notification to both
      await NotificationService.sendRideCompletedNotification(
        rideData.riderId,
        {
          rideRequestId,
          finalFare,
          distance: rideData.distance,
        }
      );
    } catch (error) {
      console.error('Error completing ride:', error);
      throw error;
    }
  }

  /**
   * Subscribe to host pending ride requests (real-time)
   */
  static subscribeToHostPendingRides(
    hostId: string,
    callback: (rides: RideRequest[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, RIDES_COLLECTION),
        where('hostId', '==', hostId),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const rides: RideRequest[] = [];
        snapshot.forEach((doc) => {
          rides.push({
            id: doc.id,
            ...doc.data(),
            rideDate: doc.data().rideDate?.toDate(),
            createdAt: doc.data().createdAt?.toDate(),
            updatedAt: doc.data().updatedAt?.toDate(),
          } as RideRequest);
        });
        callback(rides);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to pending rides:', error);
      throw error;
    }
  }

  /**
   * Subscribe to rider ride requests (real-time)
   */
  static subscribeToRiderRides(
    riderId: string,
    callback: (rides: RideRequest[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, RIDES_COLLECTION),
        where('riderId', '==', riderId),
        orderBy('createdAt', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const rides: RideRequest[] = [];
        snapshot.forEach((doc) => {
          rides.push({
            id: doc.id,
            ...doc.data(),
            rideDate: doc.data().rideDate?.toDate(),
            createdAt: doc.data().createdAt?.toDate(),
            updatedAt: doc.data().updatedAt?.toDate(),
          } as RideRequest);
        });
        callback(rides);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to rider rides:', error);
      throw error;
    }
  }

  /**
   * Get a single ride request
   */
  static async getRideRequest(rideRequestId: string): Promise<RideRequest> {
    try {
      const rideRef = doc(db, RIDES_COLLECTION, rideRequestId);
      const rideDoc = await getDoc(rideRef);

      if (!rideDoc.exists()) {
        throw new Error('Ride request not found');
      }

      const data = rideDoc.data();
      return {
        id: rideDoc.id,
        ...data,
        rideDate: data.rideDate?.toDate(),
        createdAt: data.createdAt?.toDate(),
        updatedAt: data.updatedAt?.toDate(),
      } as RideRequest;
    } catch (error) {
      console.error('Error getting ride request:', error);
      throw error;
    }
  }

  /**
   * Get upcoming rides for a user (as rider)
   */
  static async getUpcomingRides(
    riderId: string,
    limit_count: number = 10
  ): Promise<RideRequest[]> {
    try {
      const q = query(
        collection(db, RIDES_COLLECTION),
        where('riderId', '==', riderId),
        where('status', 'in', ['pending', 'accepted']),
        orderBy('rideDate', 'asc'),
        limit(limit_count)
      );

      const querySnapshot = await getDocs(q);
      const rides: RideRequest[] = [];

      querySnapshot.forEach((doc) => {
        rides.push({
          id: doc.id,
          ...doc.data(),
          rideDate: doc.data().rideDate?.toDate(),
          createdAt: doc.data().createdAt?.toDate(),
          updatedAt: doc.data().updatedAt?.toDate(),
        } as RideRequest);
      });

      return rides;
    } catch (error) {
      console.error('Error getting upcoming rides:', error);
      throw error;
    }
  }
}
