import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  onSnapshot,
  Timestamp,
  deleteDoc,
  doc,
  orderBy,
} from 'firebase/firestore';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { Photo } from '../types/firebase';

const PHOTOS_COLLECTION = 'photos';

export class PhotoService {
  /**
   * Upload photo from URI
   */
  static async uploadPhotoFromURI(
    userId: string,
    userType: 'rider' | 'host',
    rideRequestId: string,
    photoUri: string,
    latitude?: number,
    longitude?: number
  ): Promise<Photo> {
    try {
      // Convert URI to blob
      const response = await fetch(photoUri);
      const blob = await response.blob();

      // Create storage path
      const fileName = `${userType}_${rideRequestId}_${Date.now()}.jpg`;
      const storagePath = `photos/${userType}/${userId}/${fileName}`;
      const storageRef = ref(storage, storagePath);

      // Upload to Firebase Storage
      await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(storageRef);

      // Save metadata to Firestore
      const docRef = await addDoc(collection(db, PHOTOS_COLLECTION), {
        userId,
        userType,
        rideRequestId,
        imageUrl: downloadURL,
        storagePath,
        latitude,
        longitude,
        uploadedAt: Timestamp.now(),
        caption: '',
      });

      return {
        id: docRef.id,
        userId,
        userType,
        rideRequestId,
        imageUrl: downloadURL,
        storagePath,
        latitude,
        longitude,
        uploadedAt: new Date(),
        caption: '',
      };
    } catch (error) {
      console.error('Error uploading photo:', error);
      throw error;
    }
  }

  /**
   * Upload photo from blob
   */
  static async uploadPhotoFromBlob(
    userId: string,
    userType: 'rider' | 'host',
    rideRequestId: string,
    blob: Blob,
    latitude?: number,
    longitude?: number
  ): Promise<Photo> {
    try {
      // Create storage path
      const fileName = `${userType}_${rideRequestId}_${Date.now()}.jpg`;
      const storagePath = `photos/${userType}/${userId}/${fileName}`;
      const storageRef = ref(storage, storagePath);

      // Upload to Firebase Storage
      await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(storageRef);

      // Save metadata to Firestore
      const docRef = await addDoc(collection(db, PHOTOS_COLLECTION), {
        userId,
        userType,
        rideRequestId,
        imageUrl: downloadURL,
        storagePath,
        latitude,
        longitude,
        uploadedAt: Timestamp.now(),
        caption: '',
      });

      return {
        id: docRef.id,
        userId,
        userType,
        rideRequestId,
        imageUrl: downloadURL,
        storagePath,
        latitude,
        longitude,
        uploadedAt: new Date(),
        caption: '',
      };
    } catch (error) {
      console.error('Error uploading photo from blob:', error);
      throw error;
    }
  }

  /**
   * Get photos for a ride request
   */
  static async getPhotosForRide(rideRequestId: string): Promise<Photo[]> {
    try {
      const q = query(
        collection(db, PHOTOS_COLLECTION),
        where('rideRequestId', '==', rideRequestId),
        orderBy('uploadedAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const photos: Photo[] = [];

      querySnapshot.forEach((doc) => {
        photos.push({
          id: doc.id,
          ...doc.data(),
          uploadedAt: doc.data().uploadedAt?.toDate(),
        } as Photo);
      });

      return photos;
    } catch (error) {
      console.error('Error getting photos for ride:', error);
      throw error;
    }
  }

  /**
   * Get photos by user
   */
  static async getPhotosByUser(userId: string): Promise<Photo[]> {
    try {
      const q = query(
        collection(db, PHOTOS_COLLECTION),
        where('userId', '==', userId),
        orderBy('uploadedAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const photos: Photo[] = [];

      querySnapshot.forEach((doc) => {
        photos.push({
          id: doc.id,
          ...doc.data(),
          uploadedAt: doc.data().uploadedAt?.toDate(),
        } as Photo);
      });

      return photos;
    } catch (error) {
      console.error('Error getting photos by user:', error);
      throw error;
    }
  }

  /**
   * Subscribe to ride photos (real-time)
   */
  static subscribeToRidePhotos(
    rideRequestId: string,
    callback: (photos: Photo[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, PHOTOS_COLLECTION),
        where('rideRequestId', '==', rideRequestId),
        orderBy('uploadedAt', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const photos: Photo[] = [];
        snapshot.forEach((doc) => {
          photos.push({
            id: doc.id,
            ...doc.data(),
            uploadedAt: doc.data().uploadedAt?.toDate(),
          } as Photo);
        });
        callback(photos);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to ride photos:', error);
      throw error;
    }
  }

  /**
   * Delete photo
   */
  static async deletePhoto(photo: Photo): Promise<void> {
    try {
      // Delete from Storage
      const storageRef = ref(storage, photo.storagePath);
      await deleteObject(storageRef);

      // Delete from Firestore
      await deleteDoc(doc(db, PHOTOS_COLLECTION, photo.id));
    } catch (error) {
      console.error('Error deleting photo:', error);
      throw error;
    }
  }

  /**
   * Get photos with location near a coordinate
   */
  static async getPhotosNearLocation(
    latitude: number,
    longitude: number,
    radiusInKm: number = 5
  ): Promise<Photo[]> {
    try {
      // This is a simplified version. For production, use GeoFirestore or similar
      const allPhotos = await getDocs(collection(db, PHOTOS_COLLECTION));
      const nearbyPhotos: Photo[] = [];

      allPhotos.forEach((doc) => {
        const photo = doc.data();
        if (photo.latitude && photo.longitude) {
          const distance = this.calculateDistance(
            latitude,
            longitude,
            photo.latitude,
            photo.longitude
          );
          if (distance <= radiusInKm) {
            nearbyPhotos.push({
              id: doc.id,
              ...photo,
              uploadedAt: photo.uploadedAt?.toDate(),
            } as Photo);
          }
        }
      });

      return nearbyPhotos;
    } catch (error) {
      console.error('Error getting photos near location:', error);
      throw error;
    }
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private static calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371; // Radius of the Earth in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  private static toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}
