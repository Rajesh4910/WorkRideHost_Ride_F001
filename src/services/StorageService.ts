import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  uploadString,
} from 'firebase/storage';
import { storage } from './firebase.config';
import * as ImageManipulator from 'expo-image-manipulator';

export class StorageService {
  private static instance: StorageService;
  private readonly MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  private constructor() {}

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  /**
   * Upload photo from rider
   */
  async uploadRiderPhoto(
    userId: string,
    photoUri: string,
    photoId: string
  ): Promise<string> {
    try {
      // Compress image before upload
      const compressedUri = await this.compressImage(photoUri);

      const fileBlob = await this.uriToBlob(compressedUri);
      const fileName = `${userId}_${photoId}_${Date.now()}.jpg`;
      const storageRef = ref(storage, `riders/${userId}/photos/${fileName}`);

      await uploadBytes(storageRef, fileBlob);
      const downloadUrl = await getDownloadURL(storageRef);

      return downloadUrl;
    } catch (error) {
      console.error('Error uploading rider photo:', error);
      throw error;
    }
  }

  /**
   * Upload photo from host
   */
  async uploadHostPhoto(
    userId: string,
    photoUri: string,
    photoId: string
  ): Promise<string> {
    try {
      // Compress image before upload
      const compressedUri = await this.compressImage(photoUri);

      const fileBlob = await this.uriToBlob(compressedUri);
      const fileName = `${userId}_${photoId}_${Date.now()}.jpg`;
      const storageRef = ref(storage, `hosts/${userId}/photos/${fileName}`);

      await uploadBytes(storageRef, fileBlob);
      const downloadUrl = await getDownloadURL(storageRef);

      return downloadUrl;
    } catch (error) {
      console.error('Error uploading host photo:', error);
      throw error;
    }
  }

  /**
   * Upload ride photo
   */
  async uploadRidePhoto(
    rideRequestId: string,
    photoUri: string,
    userId: string
  ): Promise<string> {
    try {
      // Compress image before upload
      const compressedUri = await this.compressImage(photoUri);

      const fileBlob = await this.uriToBlob(compressedUri);
      const fileName = `${userId}_${Date.now()}.jpg`;
      const storageRef = ref(storage, `rides/${rideRequestId}/photos/${fileName}`);

      await uploadBytes(storageRef, fileBlob);
      const downloadUrl = await getDownloadURL(storageRef);

      return downloadUrl;
    } catch (error) {
      console.error('Error uploading ride photo:', error);
      throw error;
    }
  }

  /**
   * Upload avatar image
   */
  async uploadAvatar(
    userId: string,
    photoUri: string,
    userRole: 'rider' | 'host'
  ): Promise<string> {
    try {
      // Compress image before upload
      const compressedUri = await this.compressImage(photoUri);

      const fileBlob = await this.uriToBlob(compressedUri);
      const fileName = `avatar_${Date.now()}.jpg`;
      const storageRef = ref(
        storage,
        `${userRole === 'rider' ? 'riders' : 'hosts'}/${userId}/avatar/${fileName}`
      );

      await uploadBytes(storageRef, fileBlob);
      const downloadUrl = await getDownloadURL(storageRef);

      return downloadUrl;
    } catch (error) {
      console.error('Error uploading avatar:', error);
      throw error;
    }
  }

  /**
   * Upload document (verification, license, etc.)
   */
  async uploadDocument(
    userId: string,
    documentUri: string,
    documentType: string,
    userRole: 'rider' | 'host'
  ): Promise<string> {
    try {
      const fileBlob = await this.uriToBlob(documentUri);

      // Check file size
      if (fileBlob.size > this.MAX_FILE_SIZE) {
        throw new Error('File size exceeds 5MB limit');
      }

      const fileName = `${documentType}_${Date.now()}`;
      const storageRef = ref(
        storage,
        `${userRole === 'rider' ? 'riders' : 'hosts'}/${userId}/documents/${fileName}`
      );

      await uploadBytes(storageRef, fileBlob);
      const downloadUrl = await getDownloadURL(storageRef);

      return downloadUrl;
    } catch (error) {
      console.error('Error uploading document:', error);
      throw error;
    }
  }

  /**
   * Delete a file from storage
   */
  async deleteFile(fileUrl: string): Promise<void> {
    try {
      const fileRef = ref(storage, fileUrl);
      await deleteObject(fileRef);
    } catch (error) {
      console.error('Error deleting file:', error);
    }
  }

  /**
   * Get download URL for a file
   */
  async getDownloadUrl(filePath: string): Promise<string> {
    try {
      const fileRef = ref(storage, filePath);
      const downloadUrl = await getDownloadURL(fileRef);
      return downloadUrl;
    } catch (error) {
      console.error('Error getting download URL:', error);
      throw error;
    }
  }

  /**
   * Compress image using expo-image-manipulator
   */
  private async compressImage(imageUri: string): Promise<string> {
    try {
      const manipulatedImage = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ resize: { width: 800, height: 800 } }],
        { compress: 0.7, format: 'jpeg' }
      );

      return manipulatedImage.uri;
    } catch (error) {
      console.error('Error compressing image:', error);
      // If compression fails, return original URI
      return imageUri;
    }
  }

  /**
   * Convert URI to Blob
   */
  private async uriToBlob(uri: string): Promise<Blob> {
    const response = await fetch(uri);
    return await response.blob();
  }

  /**
   * Validate file size
   */
  private validateFileSize(fileSize: number): boolean {
    return fileSize <= this.MAX_FILE_SIZE;
  }

  /**
   * Get file extension from URI
   */
  private getFileExtension(uri: string): string {
    return uri.split('.').pop() || 'jpg';
  }

  /**
   * Check if file is image
   */
  private isImageFile(fileName: string): boolean {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    const extension = this.getFileExtension(fileName).toLowerCase();
    return imageExtensions.includes(extension);
  }

  /**
   * Check if file is document
   */
  private isDocumentFile(fileName: string): boolean {
    const docExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];
    const extension = this.getFileExtension(fileName).toLowerCase();
    return docExtensions.includes(extension);
  }
}

export default StorageService;
