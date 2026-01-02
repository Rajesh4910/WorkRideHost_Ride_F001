/**
 * Central export point for all Firebase services
 * Usage: import { RideRequestService, ChatService, ... } from '@/services'
 */

export { RideRequestService } from './RideRequestService';
export { NotificationService } from './NotificationService';
export { ChatService } from './ChatService';
export { PhotoService } from './PhotoService';
export { StorageService } from './StorageService';

// Export Firebase config for direct use if needed
export { auth, db, storage, messaging } from './firebase.config';
