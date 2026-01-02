# Firebase Setup Checklist

Complete this checklist to fully implement Firebase in your WorkRide app.

## Phase 1: Firebase Project Setup ✅ (Do First)

- [ ] Create Firebase project at https://firebase.google.com
- [ ] Enable Authentication (Email/Password, Google, Phone)
- [ ] Create Firestore database (Production mode)
- [ ] Create Cloud Storage bucket
- [ ] Enable Cloud Messaging (FCM)
- [ ] Get Firebase credentials:
  - API Key
  - Auth Domain
  - Project ID
  - Storage Bucket
  - Messaging Sender ID
  - App ID
  - Measurement ID

- [ ] Update `src/services/firebase.config.ts` with your credentials

```typescript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};
```

## Phase 2: Firestore Security Rules ✅ (Do Second)

Configure security rules in Firebase Console → Firestore → Rules

Replace with these rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection
    match /users/{userId} {
      allow read: if request.auth.uid != null;
      allow write: if request.auth.uid == userId;
    }
    
    // Ride Requests
    match /rideRequests/{rideId} {
      allow read: if request.auth.uid == resource.data.riderId || 
                     request.auth.uid == resource.data.hostId;
      allow create: if request.auth.uid == request.resource.data.riderId;
      allow update: if request.auth.uid == resource.data.riderId || 
                       request.auth.uid == resource.data.hostId;
    }
    
    // Conversations
    match /conversations/{conversationId} {
      allow read: if request.auth.uid in resource.data.participants;
      allow create: if request.auth.uid != null;
      
      match /messages/{messageId} {
        allow read: if request.auth.uid in get(/databases/$(database)/documents/conversations/$(conversationId)).data.participants;
        allow create: if request.auth.uid == request.resource.data.senderId;
      }
    }
    
    // Notifications
    match /notifications/{userId}/{document=**} {
      allow read: if request.auth.uid == userId;
      allow write: if request.auth.uid == userId;
      allow create: if request.auth.uid != null;
    }
    
    // Photos
    match /photos/{photoId} {
      allow read: if true;
      allow create: if request.auth.uid == request.resource.data.userId;
      allow update: if request.auth.uid == request.resource.data.userId;
      allow delete: if request.auth.uid == resource.data.userId;
    }
  }
}
```

## Phase 3: Cloud Storage Rules ✅ (Do Third)

Configure storage rules in Firebase Console → Storage → Rules

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Riders photos
    match /riders/{userId}/photos/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth.uid == userId;
    }
    
    // Hosts photos
    match /hosts/{userId}/photos/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth.uid == userId;
    }
    
    // Rider avatars
    match /riders/{userId}/avatar/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth.uid == userId;
    }
    
    // Host avatars
    match /hosts/{userId}/avatar/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth.uid == userId;
    }
    
    // Documents (license, verification)
    match /riders/{userId}/documents/{allPaths=**} {
      allow read: if request.auth.uid == userId;
      allow write: if request.auth.uid == userId;
    }
    
    match /hosts/{userId}/documents/{allPaths=**} {
      allow read: if request.auth.uid == userId;
      allow write: if request.auth.uid == userId;
    }
    
    // Ride photos
    match /rides/{rideId}/photos/{allPaths=**} {
      allow read: if true;
      allow write: if true;
    }
  }
}
```

## Phase 4: Screen Integration ✅ (Do Fourth)

### 4.1 Update RiderHomeScreen
- [ ] Import `RideRequestService` and `StorageService`
- [ ] Add pickup/dropoff location selection
- [ ] Add fare estimation calculation
- [ ] Implement "Request Ride" button with `createRideRequest()`
- [ ] Show loading state during request
- [ ] Navigate to ride tracking screen on success

**File**: [src/screens/rider/RiderHomeScreen.tsx](src/screens/rider/RiderHomeScreen.tsx)

### 4.2 Create/Update HostRequestsScreen
- [ ] Import `RideRequestService`
- [ ] Subscribe to incoming ride requests
- [ ] Display pending requests in FlatList
- [ ] Implement Accept button with `acceptRideRequest()`
- [ ] Implement Decline button with `declineRideRequest()`
- [ ] Show request details (rider, locations, fare)
- [ ] Show loading state on button press

**File**: [src/screens/host/HostRequestsScreen.tsx](src/screens/host/HostRequestsScreen.tsx)

### 4.3 Update ChatThreadScreen
- [ ] Import `ChatService`
- [ ] Subscribe to real-time messages
- [ ] Display messages in FlatList
- [ ] Implement message input and send
- [ ] Mark messages as read on view
- [ ] Show loading state while sending
- [ ] Show "typing" indicator (optional)

**File**: [src/screens/rider/RiderChatThreadScreen.tsx](src/screens/rider/RiderChatThreadScreen.tsx)
**File**: [src/screens/host/HostChatThreadScreen.tsx](src/screens/host/HostChatThreadScreen.tsx)

### 4.4 Create PhotoGalleryScreen (New)
- [ ] Import `PhotoService` and `StorageService`
- [ ] Subscribe to nearby photos
- [ ] Filter photos by location (5-mile radius)
- [ ] Display photos on map or in grid
- [ ] Implement photo upload with image picker
- [ ] Implement like/unlike functionality
- [ ] Show photo metadata (location, likes)

**File**: [src/screens/PhotoGalleryScreen.tsx](src/screens/PhotoGalleryScreen.tsx)

### 4.5 Create NotificationCenter (New)
- [ ] Import `NotificationService`
- [ ] Subscribe to user notifications
- [ ] Display notifications in FlatList
- [ ] Implement notification tap navigation
- [ ] Implement delete/clear functionality
- [ ] Show unread badge on bottom tab

**File**: [src/screens/NotificationScreen.tsx](src/screens/NotificationScreen.tsx)

### 4.6 Update RiderTripsScreen/HostRidesScreen
- [ ] Subscribe to user's ride requests
- [ ] Show ride status (pending, accepted, completed, cancelled)
- [ ] Show rider/host details
- [ ] Implement rating system
- [ ] Show earnings (for hosts)
- [ ] Add cancel ride option

**Files**: 
- [src/screens/rider/RiderTripsScreen.tsx](src/screens/rider/RiderTripsScreen.tsx)
- [src/screens/host/HostRequestsScreen.tsx](src/screens/host/HostRequestsScreen.tsx)

## Phase 5: Install Required Dependencies ✅ (Do Fifth)

```bash
npm install expo-image-picker
npm install expo-image-manipulator
npm install @react-navigation/bottom-tabs
npm install react-native-safe-area-context
npm install @react-native-community/geolocation
```

OR if using Expo:

```bash
expo install expo-image-picker
expo install expo-image-manipulator
expo install @react-navigation/bottom-tabs
expo install react-native-safe-area-context
expo install @react-native-community/geolocation
```

## Phase 6: Test Real-time Features ✅ (Do Sixth)

### 6.1 Test Ride Request Flow
- [ ] Create rider account
- [ ] Create host account
- [ ] Request ride as rider
- [ ] Verify host receives notification
- [ ] Accept/decline request
- [ ] Verify rider receives notification

### 6.2 Test Chat
- [ ] Send message as rider
- [ ] Verify host receives message in real-time
- [ ] Send message as host
- [ ] Verify rider receives message
- [ ] Test read receipts

### 6.3 Test Photo Upload
- [ ] Upload photo as rider
- [ ] Upload photo as host
- [ ] Verify photos appear in gallery
- [ ] Test like/unlike functionality
- [ ] Test location filtering

### 6.4 Test Notifications
- [ ] Verify all notification types appear
- [ ] Test notification navigation
- [ ] Test mark as read
- [ ] Test clear notification

## Phase 7: Add Push Notifications (Optional) ✅ (Do Seventh)

- [ ] Get FCM token in AuthContext
- [ ] Save FCM token to user profile in Firestore
- [ ] Configure Cloud Functions for push notifications
- [ ] Test push notifications on device
- [ ] Handle notification in background/foreground

## Phase 8: Analytics & Monitoring (Optional) ✅ (Do Eighth)

- [ ] Enable Google Analytics
- [ ] Add event tracking for key actions
- [ ] Monitor Firestore usage
- [ ] Monitor Cloud Storage usage
- [ ] Set up error logging (Crashlytics)

## Common Issues & Fixes

### Issue: "Permission denied" on Firestore read/write
**Solution**: Check security rules match your collection structure. Ensure `request.auth.uid` matches document ownership.

### Issue: Real-time listeners not updating
**Solution**: Verify `unsubscribe()` is properly returned from `useEffect`. Check Firestore rules allow read access.

### Issue: Image upload fails
**Solution**: Check Storage rules. Verify image URI is accessible. Check file size < 5MB.

### Issue: Notifications not received
**Solution**: Check Firestore rules allow write to notifications collection. Verify user ID matches.

### Issue: Chat messages not appearing
**Solution**: Check conversation participants array includes both users. Verify messages subcollection structure.

## Performance Tips

1. **Pagination**: Always limit Firestore queries with `limit()` to ~50 items
2. **Unsubscribe**: Always call returned function from `subscribeToX` in useEffect cleanup
3. **Indexes**: Firestore will prompt to create indexes for complex queries
4. **Image Compression**: StorageService automatically compresses images to 0.7 quality
5. **Offline**: Firebase SDK includes offline persistence (works automatically)

## Completed Services

- ✅ RideRequestService - Complete CRUD + real-time
- ✅ NotificationService - Complete with subscriptions
- ✅ ChatService - Real-time messaging
- ✅ PhotoService - Location-based gallery
- ✅ StorageService - Image upload with compression

## Files Created

- ✅ `src/services/firebase.config.ts` - Firebase initialization
- ✅ `src/types/firebase.types.ts` - TypeScript interfaces
- ✅ `src/services/RideRequestService.ts` - Ride management
- ✅ `src/services/NotificationService.ts` - Notifications
- ✅ `src/services/ChatService.ts` - Chat messaging
- ✅ `src/services/PhotoService.ts` - Photo gallery
- ✅ `src/services/StorageService.ts` - File uploads
- ✅ `src/services/index.ts` - Service exports
- ✅ `FIREBASE_IMPLEMENTATION_PLAN.md` - Architecture overview
- ✅ `FIREBASE_SERVICES_INTEGRATION_GUIDE.md` - Usage examples

## What's Next

Once you complete the checklist:

1. Test with real Firebase project
2. Implement screen integrations one by one
3. Add push notifications for better UX
4. Set up analytics for monitoring
5. Deploy to production

**Need Help?** Refer to:
- [FIREBASE_SERVICES_INTEGRATION_GUIDE.md](FIREBASE_SERVICES_INTEGRATION_GUIDE.md) - Code examples
- [FIREBASE_IMPLEMENTATION_PLAN.md](FIREBASE_IMPLEMENTATION_PLAN.md) - Architecture
- Firebase Docs: https://firebase.google.com/docs
