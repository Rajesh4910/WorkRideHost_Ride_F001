// User Types
export type UserRole = 'HOST' | 'RIDER';

export interface WorkRideUser {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  photoUrl?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  location?: {
    latitude: number;
    longitude: number;
  };
}

// Ride Request Types
export type RideRequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'COMPLETED';

export interface RideRequest {
  id: string;
  riderId: string;
  riderName: string;
  riderPhoto?: string;
  hostId?: string;
  hostName?: string;
  hostPhoto?: string;
  pickupLocation: {
    latitude: number;
    longitude: number;
    address: string;
  };
  dropoffLocation: {
    latitude: number;
    longitude: number;
    address: string;
  };
  pickupTime: Date;
  passengers: number;
  fare?: number;
  status: RideRequestStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  acceptedAt?: Date;
  completedAt?: Date;
}

// Chat/Message Types
export interface ChatMessage {
  id: string;
  rideRequestId: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  receiverId: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
}

export interface ChatThread {
  id: string;
  rideRequestId: string;
  riderId: string;
  hostId: string;
  lastMessage?: string;
  lastMessageTime?: Date;
  lastMessageSenderId?: string;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// Notification Types
export type NotificationType =
  | 'RIDE_REQUEST'
  | 'REQUEST_ACCEPTED'
  | 'REQUEST_DECLINED'
  | 'REQUEST_CANCELLED'
  | 'NEW_MESSAGE'
  | 'RIDE_COMPLETED'
  | 'PHOTO_UPLOADED';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  rideRequestId?: string;
  senderName?: string;
  senderPhoto?: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: Date;
}

// Photo Types
export interface UserPhoto {
  id: string;
  userId: string;
  url: string;
  location?: {
    latitude: number;
    longitude: number;
    address: string;
  };
  timestamp: Date;
  isProfilePhoto: boolean;
}

// Location Types
export interface Location {
  latitude: number;
  longitude: number;
  address: string;
}

// Ride Statistics
export interface RideStatistics {
  totalRides: number;
  totalEarnings: number;
  averageRating: number;
  completionRate: number;
}
