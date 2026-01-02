# Firebase Implementation Plan for WorkRide

## Overview
Implement Firebase Firestore, Storage, and Cloud Messaging for:
- Ride requests management
- Real-time chat/messaging
- Photo uploads and display
- Push notifications
- Real-time data synchronization

---

## 1. Firestore Database Structure

### Collections:

#### A. `rideRequests`
```
rideRequests/
├── {requestId}
│   ├── riderId: string
│   ├── riderName: string
│   ├── riderPhone: string
│   ├── hostId: string
│   ├── hostName: string
│   ├── pickupLocation: {lat, lng, address}
│   ├── dropLocation: {lat, lng, address}
│   ├── fare: number
│   ├── distance: string
│   ├── passengers: number
│   ├── status: "pending" | "accepted" | "declined" | "cancelled"
│   ├── createdAt: timestamp
│   ├── acceptedAt: timestamp
│   ├── cancelledAt: timestamp
│   └── notes: string
```

#### B. `messages`
```
messages/
├── {conversationId}
│   ├── rideRequestId: string
│   ├── riderId: string
│   ├── hostId: string
│   ├── messages: subcollection
│   │   ├── {messageId}
│   │   │   ├── senderId: string
│   │   │   ├── senderName: string
│   │   │   ├── text: string
│   │   │   ├── timestamp: timestamp
│   │   │   └── read: boolean
│   └── lastMessage: string
│   └── lastMessageTime: timestamp
```

#### C. `photos`
```
photos/
├── {photoId}
│   ├── userId: string
│   ├── userType: "rider" | "host"
│   ├── userName: string
│   ├── imageUrl: string (URL from Storage)
│   ├── rideRequestId: string (if specific to a ride)
│   ├── latitude: number
│   ├── longitude: number
│   ├── address: string
│   ├── timestamp: timestamp
│   └── likes: number
```

#### D. `notifications`
```
notifications/
├── {userId}
│   ├── {notificationId}
│   │   ├── type: "ride_request" | "ride_accepted" | "ride_declined" | "ride_cancelled" | "new_message"
│   │   ├── rideRequestId: string
│   │   ├── fromUserId: string
│   │   ├── fromUserName: string
│   │   ├── title: string
│   │   ├── message: string
│   │   ├── timestamp: timestamp
│   │   ├── read: boolean
│   │   └── actionData: object
```

#### E. `users` (Extended)
```
users/
├── {userId}
│   ├── email: string
│   ├── firstName: string
│   ├── lastName: string
│   ├── phone: string
│   ├── role: "host" | "rider"
│   ├── profilePhoto: string (URL)
│   ├── rating: number
│   ├── totalRides: number
│   ├── totalEarnings: number (for hosts)
│   ├── createdAt: timestamp
│   └── lastActive: timestamp
```

---

## 2. Firebase Storage Structure

```
gs://workride-app/
├── riders/
│   └── {userId}/
│       ├── profile/
│       │   └── profilePhoto.jpg
│       └── photos/
│           └── {photoId}.jpg
├── hosts/
│   └── {userId}/
│       ├── profile/
│       │   └── profilePhoto.jpg
│       └── photos/
│           └── {photoId}.jpg
└── rides/
    └── {rideRequestId}/
        └── {photoId}.jpg
```

---

## 3. Implementation Tasks

### Phase 1: Firebase Setup & Services
- [ ] Install Firebase packages
- [ ] Create firebase.config.ts
- [ ] Create Firestore service
- [ ] Create Storage service
- [ ] Create Authentication service extensions
- [ ] Create Cloud Messaging service

### Phase 2: Ride Request System
- [ ] Create RideRequest data model
- [ ] Create RideRequestService
  - [ ] Create ride request
  - [ ] Get ride requests for host
  - [ ] Accept/Decline ride
  - [ ] Cancel ride request
  - [ ] Real-time listener
- [ ] Update RiderHomeScreen to create requests
- [ ] Create HostRequestsScreen to view and manage requests
- [ ] Add notification triggers

### Phase 3: Chat System
- [ ] Create Message data model
- [ ] Create ChatService
  - [ ] Create conversation
  - [ ] Send message
  - [ ] Get messages (paginated)
  - [ ] Mark as read
  - [ ] Real-time message listener
- [ ] Create ChatThreadScreen
- [ ] Add notification for new messages
- [ ] Handle conversation list

### Phase 4: Photo Upload & Display
- [ ] Create PhotoService
  - [ ] Upload photo to Storage
  - [ ] Save photo metadata to Firestore
  - [ ] Get photos by location
  - [ ] Delete photo
- [ ] Create PhotoUploadScreen
- [ ] Create PhotoGalleryScreen
- [ ] Display photos on map with markers

### Phase 5: Notifications
- [ ] Setup Cloud Messaging
- [ ] Create notification handlers
- [ ] Implement foreground & background notifications
- [ ] Local notification fallback
- [ ] Create notification UI

### Phase 6: Real-time Updates
- [ ] Implement Firestore listeners
- [ ] Handle connection state
- [ ] Implement offline support
- [ ] Sync pending changes

---

## 4. Key Flows

### Ride Request Flow
```
Rider creates request
  ↓
Firestore: Create in rideRequests
  ↓
Cloud Messaging: Send notification to Host
  ↓
Host App: Show request notification
  ↓
Host accepts/declines
  ↓
Firestore: Update request status
  ↓
Cloud Messaging: Notify Rider
  ↓
Rider App: Show notification
  ↓
Option to Chat: Create conversation
```

### Chat Flow
```
Click "Chat" on ride request
  ↓
Check if conversation exists
  ↓
If no: Create conversation document
  ↓
Open ChatThreadScreen
  ↓
Send message: Save to messages subcollection
  ↓
Firestore listener: Update UI in real-time
  ↓
Cloud Messaging: Notify if app is background
```

### Photo Upload Flow
```
User clicks "Upload Photo"
  ↓
Select photo from gallery
  ↓
Upload to Storage: riders/{userId}/photos/{photoId}
  ↓
Create metadata in Firestore
  ↓
Get download URL
  ↓
Save photo doc with location
  ↓
Display in PhotoGalleryScreen
```

### Cancellation Flow
```
Rider cancels ride request
  ↓
Firestore: Update status to "cancelled"
  ↓
Cloud Messaging: Notify Host
  ↓
Update UI on both apps
```

---

## 5. Required Packages

```bash
npm install firebase @react-native-firebase/app @react-native-firebase/firestore @react-native-firebase/storage @react-native-firebase/messaging @react-native-firebase/auth
```

---

## 6. Security Rules

### Firestore Rules
```
- Users can only read/write their own data
- Ride requests: Both rider and host can read
- Messages: Only involved parties can read/write
- Photos: Public read, authenticated users can upload
- Notifications: Users can only read their own
```

### Storage Rules
```
- Users can upload to their own folder
- Public read access to all photos
- Delete only own uploads
```

---

## 7. Files to Create

1. `src/services/firebase.config.ts`
2. `src/services/FirestoreService.ts`
3. `src/services/StorageService.ts`
4. `src/services/ChatService.ts`
5. `src/services/RideRequestService.ts`
6. `src/services/PhotoService.ts`
7. `src/services/NotificationService.ts`
8. `src/types/firebase.types.ts`
9. `src/screens/host/HostRideRequestDetailsScreen.tsx`
10. `src/screens/ChatThreadScreen.tsx` (Updated)
11. `src/screens/PhotoUploadScreen.tsx`
12. `src/screens/PhotoGalleryScreen.tsx`
13. `src/context/NotificationContext.tsx`

---

## 8. Priority Order

1. Firebase setup & authentication integration
2. Ride request system (core feature)
3. Notifications (essential for UX)
4. Chat system
5. Photo uploads & gallery

---

## 9. Testing Checklist

- [ ] Create ride request as Rider
- [ ] Host receives notification
- [ ] Host accepts/declines
- [ ] Rider receives notification
- [ ] Chat works in real-time
- [ ] Photo upload and display
- [ ] Cancellation notifies host
- [ ] Offline mode works
- [ ] Push notifications work
