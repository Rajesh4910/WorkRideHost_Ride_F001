// Ride Request Types
export interface RideRequest {
  id: string;
  riderId: string;
  riderName: string;
  riderPhone: string;
  riderPhoto?: string;
  hostId?: string;
  hostName?: string;
  hostPhone?: string;
  hostPhoto?: string;
  pickupLocation: Location;
  dropLocation: Location;
  fare: number;
  distance: string;
  passengers: number;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
  createdAt: number; // timestamp
  acceptedAt?: number;
  declinedAt?: number;
  cancelledAt?: number;
  notes: string;
}

export interface Location {
  latitude: number;
  longitude: number;
  address: string;
  placeId?: string;
}

// Message Types
export interface Conversation {
  id: string;
  rideRequestId: string;
  riderId: string;
  hostId: string;
  lastMessage: string;
  lastMessageTime: number;
  lastMessageSenderId: string;
  unreadCount: number;
  createdAt: number;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  read: boolean;
  photoUrl?: string;
}

// Photo Types
export interface Photo {
  id: string;
  userId: string;
  userType: 'rider' | 'host';
  userName: string;
  imageUrl: string;
  location: Location;
  rideRequestId?: string;
  timestamp: number;
  likes: number;
  likedBy?: string[]; // Array of user IDs who liked
}

// Notification Types
export type NotificationType = 
  | 'ride_request' 
  | 'ride_accepted' 
  | 'ride_declined' 
  | 'ride_cancelled' 
  | 'new_message'
  | 'chat_initiated';

export interface Notification {
  id: string;
  type: NotificationType;
  userId: string;
  fromUserId: string;
  fromUserName: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  actionData: {
    rideRequestId?: string;
    conversationId?: string;
    photoId?: string;
    [key: string]: any;
  };
}

// User Extended Type
export interface UserProfile extends BaseUser {
  profilePhoto?: string;
  rating: number;
  totalRides: number;
  totalEarnings?: number; // For hosts
  completedRides: number;
  cancelledRides: number;
  averageRating: number;
  bio?: string;
  documents?: {
    drivingLicense?: {
      verified: boolean;
      verifiedAt?: number;
    };
    bankDetails?: {
      verified: boolean;
      verifiedAt?: number;
    };
  };
}

export interface BaseUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: 'host' | 'rider';
  createdAt: number;
  lastActive: number;
}

// Request Status Update
export interface RideStatusUpdate {
  requestId: string;
  status: RideRequest['status'];
  timestamp: number;
  userId: string;
}

// Chat Message Send
export interface SendMessageParams {
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  photoUrl?: string;
}

// Photo Upload Progress
export interface UploadProgress {
  progress: number;
  loaded: number;
  total: number;
}

// Service Error Response
export interface ServiceError {
  code: string;
  message: string;
  details?: any;
}

// Query Options
export interface QueryOptions {
  limit?: number;
  orderBy?: string;
  direction?: 'asc' | 'desc';
  where?: Array<{ field: string; operator: any; value: any }>;
}
