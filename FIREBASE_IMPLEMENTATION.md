# Firebase Implementation Guide

This document describes the complete Firebase integration for the WorkRide application, including ride requests, notifications, chat, and photo uploads.

## Overview

The Firebase implementation is divided into several services and hooks:

- **RideRequestService**: Manage ride requests (create, accept, decline, cancel, complete)
- **NotificationService**: Handle notifications for all ride events and messages
- **ChatService**: Real-time messaging between riders and hosts
- **PhotoService**: Upload and retrieve photos for ride evidence
- **Custom React Hooks**: Easy integration with React components

## Setup Instructions

### 1. Firebase Project Configuration

Update `src/config/firebase.ts` with your Firebase credentials:

```typescript
const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_AUTH_DOMAIN',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_STORAGE_BUCKET',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
};
```

### 2. Firestore Database Structure

Create the following collections in your Firestore database:

#### Collections:
- `rideRequests` - Stores all ride requests
- `notifications` - User notifications
- `messages` - Chat messages
- `chatThreads` - Chat conversation threads
- `photos` - Photo metadata and references
- `users` - User profiles (optional)

### 3. Firebase Storage Setup

Enable Cloud Storage and set up the following folder structure:
```
storage/
├── photos/
│   ├── rider/
│   │   └── {userId}/
│   │       └── {photoId}.jpg
│   └── host/
│       └── {userId}/
│           └── {photoId}.jpg
```

## Service Documentation

### RideRequestService

Handle the complete lifecycle of ride requests.

#### Methods:

##### Create Ride Request
```typescript
import { RideRequestService } from '@/services/RideRequestServiceNew';

const rideRequest = await RideRequestService.createRideRequest(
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
);
```

##### Accept Ride Request
```typescript
await RideRequestService.acceptRideRequest(rideRequestId: string);
// Automatically sends notification to rider
```

##### Decline Ride Request
```typescript
await RideRequestService.declineRideRequest(
  rideRequestId: string,
  reason?: string  // Optional decline reason
);
// Automatically sends notification to rider
```

##### Cancel Ride Request
```typescript
await RideRequestService.cancelRideRequest(
  rideRequestId: string,
  reason?: string  // Optional cancellation reason
);
// Automatically sends notification to host
```

##### Complete Ride
```typescript
await RideRequestService.completeRide(
  rideRequestId: string,
  finalFare: number
);
// Automatically sends notification to rider
```

##### Get Host Ride Requests
```typescript
// Get all pending requests for a host
const rides = await RideRequestService.getHostRideRequests(hostId);

// Get specific status
const pending = await RideRequestService.getHostRideRequests(hostId, 'pending');
const accepted = await RideRequestService.getHostRideRequests(hostId, 'accepted');
```

##### Subscribe to Real-Time Updates
```typescript
// Subscribe to pending rides (real-time)
const unsubscribe = RideRequestService.subscribeToHostPendingRides(
  hostId,
  (rides) => {
    // Handle updates
  }
);

// Unsubscribe when component unmounts
unsubscribe();
```

### NotificationService

Manage notifications for all ride events and messages.

#### Methods:

##### Send Ride Request Notification
```typescript
// Automatically sent by RideRequestService.createRideRequest()
// But can be sent manually:
await NotificationService.sendRideRequestNotification(hostId, {
  rideRequestId: string,
  riderName: string,
  riderPhoto?: string,
  startLocation: string,
  endLocation: string,
  estimatedFare: number,
});
```

##### Send Ride Accepted Notification
```typescript
// Automatically sent by RideRequestService.acceptRideRequest()
```

##### Send Ride Declined Notification
```typescript
// Automatically sent by RideRequestService.declineRideRequest()
```

##### Send Ride Cancelled Notification
```typescript
// Automatically sent by RideRequestService.cancelRideRequest()
```

##### Send New Message Notification
```typescript
// Automatically sent by ChatService.sendMessage()
```

##### Get User Notifications
```typescript
const notifications = await NotificationService.getUserNotifications(userId);
```

##### Subscribe to Notifications (Real-Time)
```typescript
const unsubscribe = NotificationService.subscribeToNotifications(
  userId,
  (notifications) => {
    // Handle updates
  }
);
```

##### Mark as Read
```typescript
await NotificationService.markAsRead(notificationId);
await NotificationService.markAllAsRead(userId);
```

### ChatService

Handle real-time messaging between riders and hosts.

#### Methods:

##### Create/Get Chat Thread
```typescript
const threadId = await ChatService.createOrGetChatThread(
  rideRequestId: string,
  riderId: string,
  hostId: string
);
```

##### Send Message
```typescript
const messageId = await ChatService.sendMessage(
  rideRequestId: string,
  senderId: string,
  senderName: string,
  senderPhoto: string | undefined,
  receiverId: string,
  receiverName: string,
  message: string
);
// Automatically sends notification to receiver
```

##### Get Chat History
```typescript
const messages = await ChatService.getChatHistory(rideRequestId);
```

##### Get User Chat Threads
```typescript
const threads = await ChatService.getUserChatThreads(userId);
```

##### Subscribe to Chat (Real-Time)
```typescript
const unsubscribe = ChatService.subscribeToChat(
  rideRequestId,
  (messages) => {
    // Handle updates
  }
);
```

##### Mark Messages as Read
```typescript
await ChatService.markMessagesAsRead(rideRequestId, receiverId);
```

### PhotoService

Manage photo uploads and retrieval.

#### Methods:

##### Upload Photo from URI
```typescript
const photo = await PhotoService.uploadPhotoFromURI(
  userId: string,
  userType: 'rider' | 'host',
  rideRequestId: string,
  photoUri: string,  // Local file URI
  latitude?: number,
  longitude?: number
);
```

##### Upload Photo from Blob
```typescript
const photo = await PhotoService.uploadPhotoFromBlob(
  userId: string,
  userType: 'rider' | 'host',
  rideRequestId: string,
  blob: Blob,
  latitude?: number,
  longitude?: number
);
```

##### Get Photos for Ride
```typescript
const photos = await PhotoService.getPhotosForRide(rideRequestId);
```

##### Get Photos by User
```typescript
const photos = await PhotoService.getPhotosByUser(userId);
```

##### Subscribe to Ride Photos (Real-Time)
```typescript
const unsubscribe = PhotoService.subscribeToRidePhotos(
  rideRequestId,
  (photos) => {
    // Handle updates
  }
);
```

##### Delete Photo
```typescript
await PhotoService.deletePhoto(photo);
```

## React Hooks

Custom hooks are provided for easy integration with React components:

### useHostPendingRides
```typescript
import { useHostPendingRides } from '@/hooks/useFirebase';

function HostRequestsScreen({ hostId }: { hostId: string }) {
  const { rides, loading } = useHostPendingRides(hostId);

  if (loading) return <Text>Loading...</Text>;

  return (
    <FlatList
      data={rides}
      renderItem={({ item }) => <RideRequestCard ride={item} />}
      keyExtractor={(item) => item.id}
    />
  );
}
```

### useRiderRides
```typescript
import { useRiderRides } from '@/hooks/useFirebase';

function RiderTripsScreen({ riderId }: { riderId: string }) {
  const { rides, loading } = useRiderRides(riderId);

  return <RidesList rides={rides} />;
}
```

### useUserNotifications
```typescript
import { useUserNotifications } from '@/hooks/useFirebase';

function NotificationsScreen({ userId }: { userId: string }) {
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead 
  } = useUserNotifications(userId);

  return (
    <View>
      <Text>Unread: {unreadCount}</Text>
      <Button title="Mark All as Read" onPress={markAllAsRead} />
      <NotificationsList notifications={notifications} />
    </View>
  );
}
```

### useChatMessages
```typescript
import { useChatMessages } from '@/hooks/useFirebase';

function ChatScreen({ rideRequestId }: { rideRequestId: string }) {
  const { messages, loading } = useChatMessages(rideRequestId);

  return <MessagesList messages={messages} />;
}
```

### useSendMessage
```typescript
import { useSendMessage } from '@/hooks/useFirebase';

function ChatScreen() {
  const { send, loading } = useSendMessage();

  const handleSend = async (message: string) => {
    await send(
      rideRequestId,
      senderId,
      senderName,
      senderPhoto,
      receiverId,
      receiverName,
      message
    );
  };

  return <ChatInput onSend={handleSend} loading={loading} />;
}
```

### useUploadPhoto
```typescript
import { useUploadPhoto } from '@/hooks/useFirebase';

function PhotoUploadScreen() {
  const { uploadFromURI, loading } = useUploadPhoto();

  const handlePickPhoto = async (photoUri: string) => {
    const photo = await uploadFromURI(
      userId,
      'rider',
      rideRequestId,
      photoUri,
      latitude,
      longitude
    );
  };

  return <PhotoPicker onPick={handlePickPhoto} loading={loading} />;
}
```

## Ride Request Flow

### Complete Ride Lifecycle

1. **Rider Requests Ride**
   - Calls `RideRequestService.createRideRequest()`
   - Host receives notification via `NotificationService`
   - Ride status: `pending`

2. **Host Accepts/Declines**
   - Host calls `RideRequestService.acceptRideRequest()` or `declineRideRequest()`
   - Rider receives notification
   - Ride status: `accepted` or `declined`

3. **Chat Initiation**
   - Either user can start chat via `ChatService.createOrGetChatThread()`
   - Messages sent with `ChatService.sendMessage()`
   - Chat notifications automatically sent

4. **Photo Uploads**
   - During ride, either user can upload photos via `PhotoService.uploadPhotoFromURI()`
   - Photos appear in real-time via subscription
   - Can view via `PhotoService.getPhotosForRide()`

5. **Ride Completion**
   - Host completes ride with `RideRequestService.completeRide(finalFare)`
   - Rider gets final notification
   - Ride status: `completed`

### Cancellation Flow

- **Rider Cancels**: Calls `RideRequestService.cancelRideRequest()`
- Host receives notification
- Ride status: `cancelled`

## Error Handling

All service methods throw errors that can be caught:

```typescript
try {
  await RideRequestService.acceptRideRequest(rideRequestId);
} catch (error) {
  console.error('Failed to accept ride:', error);
  // Show error message to user
}
```

Use the hook error states:

```typescript
const { accept, loading, error } = useAcceptRideRequest();

const handleAccept = async () => {
  try {
    await accept(rideRequestId);
  } catch (error) {
    Alert.alert('Error', error.message);
  }
};
```

## Type Definitions

### RideRequest
```typescript
interface RideRequest {
  id: string;
  riderId: string;
  riderName: string;
  riderPhoto?: string;
  hostId: string;
  startLocation: string;
  endLocation: string;
  startLatitude: number;
  startLongitude: number;
  endLatitude: number;
  endLongitude: number;
  distance: number;
  estimatedFare: number;
  finalFare?: number;
  rideDate: Date;
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'cancelled' | 'declined';
  createdAt: Date;
  updatedAt: Date;
}
```

### Notification
```typescript
interface Notification {
  id: string;
  userId: string;
  type: 'ride_request' | 'ride_accepted' | 'ride_declined' | 'ride_cancelled' | 'ride_completed' | 'new_message';
  title: string;
  message: string;
  data?: any;
  isRead: boolean;
  createdAt: Date;
}
```

### ChatMessage
```typescript
interface ChatMessage {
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
```

### Photo
```typescript
interface Photo {
  id: string;
  userId: string;
  userType: 'rider' | 'host';
  rideRequestId: string;
  imageUrl: string;
  storagePath: string;
  latitude?: number;
  longitude?: number;
  uploadedAt: Date;
  caption: string;
}
```

## Best Practices

1. **Always unsubscribe from listeners** when components unmount to prevent memory leaks
2. **Use hooks** instead of calling services directly in components
3. **Handle errors** with try-catch blocks or hook error states
4. **Optimize subscriptions** - only subscribe to data you need
5. **Validate user permissions** before allowing ride, chat, or photo operations
6. **Use timestamps** from Firestore for consistent time handling
7. **Store sensitive data** (user IDs, etc.) in secure auth context

## Firestore Security Rules

Example security rules to protect your data:

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Ride Requests - accessible to involved parties
    match /rideRequests/{document=**} {
      allow read: if request.auth.uid == resource.data.riderId || 
                     request.auth.uid == resource.data.hostId;
      allow create: if request.auth.uid == request.resource.data.riderId;
      allow update: if request.auth.uid == resource.data.hostId;
    }

    // Messages - accessible to chat participants
    match /messages/{document=**} {
      allow read: if request.auth.uid == resource.data.senderId || 
                     request.auth.uid == resource.data.receiverId;
      allow create: if request.auth.uid == request.resource.data.senderId;
    }

    // Notifications - accessible only to recipient
    match /notifications/{document=**} {
      allow read, delete: if request.auth.uid == resource.data.userId;
      allow update: if request.auth.uid == resource.data.userId;
    }

    // Photos - accessible to ride participants
    match /photos/{document=**} {
      allow read: if true; // Consider restricting in production
      allow create: if request.auth.uid == request.resource.data.userId;
      allow delete: if request.auth.uid == resource.data.userId;
    }
  }
}
```

## Monitoring & Analytics

Monitor these key metrics:
- Ride request acceptance rate
- Average response time for ride requests
- Chat message volume
- Photo upload frequency
- Notification delivery success rate
