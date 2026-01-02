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
  deleteDoc,
  increment,
} from 'firebase/firestore';
import { db } from './firebase.config';
import { Photo } from '../types/firebase.types';

export class PhotoService {
  private static instance: PhotoService;

  private constructor() {}

  public static getInstance(): PhotoService {
    if (!PhotoService.instance) {
      PhotoService.instance = new PhotoService();
    }
    return PhotoService.instance;
  }

  /**
   * Create photo metadata in Firestore
   */
  async createPhotoMetadata(
    userId: string,
    imageUrl: string,
    location: {
      latitude: number;
      longitude: number;
      address?: string;
    }
  ): Promise<Photo> {
    try {
      const photoRef = await addDoc(collection(db, 'photos'), {
        userId,
        imageUrl,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          address: location.address || 'Unknown Location',
        },
        timestamp: Timestamp.now(),
        likes: 0,
        likedBy: [],
        comments: [],
      });

      return {
        id: photoRef.id,
        userId,
        imageUrl,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          address: location.address || 'Unknown Location',
        },
        timestamp: Date.now(),
        likes: 0,
        likedBy: [],
        comments: [],
      } as Photo;
    } catch (error) {
      console.error('Error creating photo metadata:', error);
      throw error;
    }
  }

  /**
   * Get all photos with optional location filtering
   */
  async getPhotos(
    locationFilter?: {
      latitude: number;
      longitude: number;
      radiusMiles: number;
    }
  ): Promise<Photo[]> {
    try {
      const q = query(collection(db, 'photos'), orderBy('timestamp', 'desc'));

      const snapshot = await getDocs(q);
      let photos = snapshot.docs.map((document) => ({
        id: document.id,
        ...document.data(),
        timestamp: document.data().timestamp?.toMillis() || Date.now(),
      } as Photo));

      // Apply location filtering if provided
      if (locationFilter) {
        photos = photos.filter((photo) => {
          const distance = this.calculateDistance(
            locationFilter.latitude,
            locationFilter.longitude,
            photo.location.latitude,
            photo.location.longitude
          );
          return distance <= locationFilter.radiusMiles;
        });
      }

      return photos;
    } catch (error) {
      console.error('Error getting photos:', error);
      throw error;
    }
  }

  /**
   * Get photos by user ID
   */
  async getUserPhotos(userId: string): Promise<Photo[]> {
    try {
      const q = query(
        collection(db, 'photos'),
        where('userId', '==', userId),
        orderBy('timestamp', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((document) => ({
        id: document.id,
        ...document.data(),
        timestamp: document.data().timestamp?.toMillis() || Date.now(),
      } as Photo));
    } catch (error) {
      console.error('Error getting user photos:', error);
      throw error;
    }
  }

  /**
   * Like a photo
   */
  async likePhoto(photoId: string, userId: string): Promise<void> {
    try {
      const photoRef = doc(db, 'photos', photoId);
      const photoDoc = await getDocs(query(collection(db, 'photos')));
      
      let photoData = null;
      for (const document of photoDoc.docs) {
        if (document.id === photoId) {
          photoData = document.data();
          break;
        }
      }

      if (photoData) {
        const likedBy = photoData.likedBy || [];
        
        if (!likedBy.includes(userId)) {
          await updateDoc(photoRef, {
            likes: increment(1),
            likedBy: [...likedBy, userId],
          });
        }
      }
    } catch (error) {
      console.error('Error liking photo:', error);
    }
  }

  /**
   * Unlike a photo
   */
  async unlikePhoto(photoId: string, userId: string): Promise<void> {
    try {
      const photoRef = doc(db, 'photos', photoId);
      const photoDoc = await getDocs(query(collection(db, 'photos')));
      
      let photoData = null;
      for (const document of photoDoc.docs) {
        if (document.id === photoId) {
          photoData = document.data();
          break;
        }
      }

      if (photoData) {
        const likedBy = photoData.likedBy || [];
        
        if (likedBy.includes(userId)) {
          await updateDoc(photoRef, {
            likes: increment(-1),
            likedBy: likedBy.filter((id: string) => id !== userId),
          });
        }
      }
    } catch (error) {
      console.error('Error unliking photo:', error);
    }
  }

  /**
   * Delete a photo
   */
  async deletePhoto(photoId: string): Promise<void> {
    try {
      const photoRef = doc(db, 'photos', photoId);
      await deleteDoc(photoRef);
    } catch (error) {
      console.error('Error deleting photo:', error);
    }
  }

  /**
   * Subscribe to all photos (real-time)
   */
  subscribeToPhotos(callback: (photos: Photo[]) => void): () => void {
    try {
      const q = query(collection(db, 'photos'), orderBy('timestamp', 'desc'));

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const photos = snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
          timestamp: document.data().timestamp?.toMillis() || Date.now(),
        } as Photo));
        callback(photos);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to photos:', error);
      throw error;
    }
  }

  /**
   * Subscribe to user photos (real-time)
   */
  subscribeToUserPhotos(userId: string, callback: (photos: Photo[]) => void): () => void {
    try {
      const q = query(
        collection(db, 'photos'),
        where('userId', '==', userId),
        orderBy('timestamp', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const photos = snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
          timestamp: document.data().timestamp?.toMillis() || Date.now(),
        } as Photo));
        callback(photos);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error subscribing to user photos:', error);
      throw error;
    }
  }

  /**
   * Calculate distance between two coordinates (in miles)
   * Using Haversine formula
   */
  private calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 3959; // Earth's radius in miles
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

  private toRad(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }
}

export default PhotoService;
