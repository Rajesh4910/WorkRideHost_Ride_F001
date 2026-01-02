# Firebase Services Integration Guide

This document explains how to integrate the Firebase services into your screens and components.

## Services Overview

### 1. RideRequestService
Manages the complete ride request lifecycle: creation, acceptance, decline, cancellation, and completion.

**Key Methods:**
```typescript
// Create a ride request (Rider)
const rideRequest = await RideRequestService.getInstance().createRideRequest({
  riderId: 'user_123',
  hostId: 'host_456', // Optional - can leave for system matching
  pickupLocation: { latitude: 40.7128, longitude: -74.0060, address: '123 Main St' },
  dropoffLocation: { latitude: 40.7580, longitude: -73.9855, address: '456 Park Ave' },
  estimatedFare: 25.50,
  riderName: 'John Doe',
  riderPhone: '+1234567890'
});

// Accept ride request (Host)
await RideRequestService.getInstance().acceptRideRequest(
  rideRequestId,
  hostId,
  hostName,
  hostPhone
);

// Decline ride request (Host)
await RideRequestService.getInstance().declineRideRequest(
  rideRequestId,
  hostId,
  riderName
);

// Cancel ride request (Rider)
await RideRequestService.getInstance().cancelRideRequest(
  rideRequestId,
  riderId,
  riderName
);

// Complete ride request (Host)
await RideRequestService.getInstance().completeRideRequest(
  rideRequestId,
  rating
);

// Subscribe to host's incoming requests (real-time)
const unsubscribe = RideRequestService.getInstance().subscribeToHostRideRequests(
  hostId,
  (requests) => {
    setRideRequests(requests); // Update state
  },
  'pending' // Optional: filter by status
);

// Cleanup subscription on unmount
useEffect(() => {
  return () => unsubscribe();
}, []);
```

### 2. NotificationService
Handles all notification types and real-time updates.

**Key Methods:**
```typescript
// Get user's notifications
const notifications = await NotificationService.getInstance().getUserNotifications(userId);

// Subscribe to notifications (real-time)
const unsubscribe = NotificationService.getInstance().subscribeToNotifications(
  userId,
  (notifications) => {
    setNotifications(notifications);
  },
  false // Set true to get unread only
);

// Mark notification as read
await NotificationService.getInstance().markAsRead(userId, notificationId);

// Mark all as read
await NotificationService.getInstance().markAllAsRead(userId);

// Get unread count
const count = await NotificationService.getInstance().getUnreadCount(userId);
```

### 3. ChatService
Manages conversations and real-time messaging.

**Key Methods:**
```typescript
// Create conversation after ride acceptance (Host or Rider)
const conversation = await ChatService.getInstance().createConversation(
  rideRequestId,
  riderId,
  hostId,
  currentUserId, // Initiator
  currentUserName
);

// Send a message
const message = await ChatService.getInstance().sendMessage(
  conversationId,
  senderId,
  senderName,
  'Hello! I am near your location',
  rideRequestId
);

// Get messages (with pagination)
const messages = await ChatService.getInstance().getMessages(conversationId, 50);

// Subscribe to messages (real-time)
const unsubscribe = ChatService.getInstance().subscribeToMessages(
  conversationId,
  (messages) => {
    setMessages(messages);
  }
);

// Get user's conversations
const conversations = await ChatService.getInstance().getUserConversations(userId);

// Subscribe to conversations (real-time)
const unsubscribe = ChatService.getInstance().subscribeToConversations(
  userId,
  (conversations) => {
    setConversations(conversations);
  }
);

// Mark messages as read
await ChatService.getInstance().markAllMessagesAsRead(conversationId);

// Get unread message count
const count = await ChatService.getInstance().getUnreadCount(userId);
```

### 4. PhotoService
Manages location-based photo gallery and likes.

**Key Methods:**
```typescript
// Create photo metadata (after upload to Storage)
const photo = await PhotoService.getInstance().createPhotoMetadata(
  userId,
  imageDownloadUrl, // From StorageService
  {
    latitude: 40.7128,
    longitude: -74.0060,
    address: 'Times Square, New York'
  }
);

// Get all photos with location filtering
const photos = await PhotoService.getInstance().getPhotos({
  latitude: 40.7128,
  longitude: -74.0060,
  radiusMiles: 5 // Within 5 miles
});

// Get user's photos
const userPhotos = await PhotoService.getInstance().getUserPhotos(userId);

// Like a photo
await PhotoService.getInstance().likePhoto(photoId, userId);

// Unlike a photo
await PhotoService.getInstance().unlikePhoto(photoId, userId);

// Subscribe to all photos (real-time)
const unsubscribe = PhotoService.getInstance().subscribeToPhotos((photos) => {
  setPhotos(photos);
});

// Subscribe to user's photos (real-time)
const unsubscribe = PhotoService.getInstance().subscribeToUserPhotos(userId, (photos) => {
  setUserPhotos(photos);
});

// Delete photo
await PhotoService.getInstance().deletePhoto(photoId);
```

### 5. StorageService
Handles file uploads (photos, documents, avatars) with compression.

**Key Methods:**
```typescript
// Upload rider photo
const downloadUrl = await StorageService.getInstance().uploadRiderPhoto(
  userId,
  photoUri, // Local file URI from image picker
  photoId
);

// Upload host photo
const downloadUrl = await StorageService.getInstance().uploadHostPhoto(
  userId,
  photoUri,
  photoId
);

// Upload ride photo (during/after ride)
const downloadUrl = await StorageService.getInstance().uploadRidePhoto(
  rideRequestId,
  photoUri,
  userId
);

// Upload avatar
const downloadUrl = await StorageService.getInstance().uploadAvatar(
  userId,
  photoUri,
  'rider' // or 'host'
);

// Upload document (license, verification, etc.)
const downloadUrl = await StorageService.getInstance().uploadDocument(
  userId,
  documentUri,
  'driving_license', // document type
  'host'
);

// Delete file
await StorageService.getInstance().deleteFile(fileUrl);

// Get download URL
const url = await StorageService.getInstance().getDownloadUrl('riders/user_123/photos/photo.jpg');
```

## Integration Examples

### Example 1: Rider Requesting a Ride (RiderHomeScreen)

```typescript
import { RideRequestService, StorageService } from '@/services';

const handleRequestRide = async () => {
  try {
    setLoading(true);
    
    const rideRequest = await RideRequestService.getInstance().createRideRequest({
      riderId: currentUser.id,
      pickupLocation: {
        latitude: pickupLocation.latitude,
        longitude: pickupLocation.longitude,
        address: pickupLocation.address
      },
      dropoffLocation: {
        latitude: dropoffLocation.latitude,
        longitude: dropoffLocation.longitude,
        address: dropoffLocation.address
      },
      estimatedFare: calculateFare(distance),
      riderName: currentUser.name,
      riderPhone: currentUser.phone
    });

    // Show success message
    Alert.alert('Success', 'Ride request sent! Waiting for host response...');
    
    // Navigate to ride details screen
    navigation.navigate('RideDetails', { rideRequestId: rideRequest.id });
  } catch (error) {
    Alert.alert('Error', 'Failed to request ride. Please try again.');
  } finally {
    setLoading(false);
  }
};
```

### Example 2: Host Receiving & Accepting Requests (HostRequestsScreen)

```typescript
import { RideRequestService, ChatService } from '@/services';
import { useEffect, useState } from 'react';

const [requests, setRequests] = useState([]);

useEffect(() => {
  // Subscribe to incoming ride requests
  const unsubscribe = RideRequestService.getInstance().subscribeToHostRideRequests(
    currentUser.id,
    (incomingRequests) => {
      setRequests(incomingRequests);
    },
    'pending' // Only pending requests
  );

  return () => unsubscribe();
}, [currentUser.id]);

const handleAcceptRequest = async (rideRequest) => {
  try {
    // Accept the request
    await RideRequestService.getInstance().acceptRideRequest(
      rideRequest.id,
      currentUser.id,
      currentUser.name,
      currentUser.phone
    );

    // Create conversation for chat
    await ChatService.getInstance().createConversation(
      rideRequest.id,
      rideRequest.riderId,
      currentUser.id,
      currentUser.id, // Host initiates
      currentUser.name
    );

    Alert.alert('Success', 'Ride accepted! Chat opened.');
  } catch (error) {
    Alert.alert('Error', 'Failed to accept request.');
  }
};

const handleDeclineRequest = async (rideRequest) => {
  try {
    await RideRequestService.getInstance().declineRideRequest(
      rideRequest.id,
      currentUser.id,
      rideRequest.riderName
    );
    Alert.alert('Declined', 'Request declined.');
  } catch (error) {
    Alert.alert('Error', 'Failed to decline request.');
  }
};
```

### Example 3: Real-time Chat (ChatThreadScreen)

```typescript
import { ChatService } from '@/services';
import { useEffect, useState } from 'react';

const [messages, setMessages] = useState([]);
const [messageText, setMessageText] = useState('');

useEffect(() => {
  // Subscribe to real-time messages
  const unsubscribe = ChatService.getInstance().subscribeToMessages(
    conversationId,
    (newMessages) => {
      setMessages(newMessages);
      // Auto-scroll to bottom
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }
  );

  // Mark messages as read
  ChatService.getInstance().markAllMessagesAsRead(conversationId);

  return () => unsubscribe();
}, [conversationId]);

const handleSendMessage = async () => {
  if (!messageText.trim()) return;

  try {
    await ChatService.getInstance().sendMessage(
      conversationId,
      currentUser.id,
      currentUser.name,
      messageText,
      rideRequestId
    );

    setMessageText(''); // Clear input
  } catch (error) {
    Alert.alert('Error', 'Failed to send message.');
  }
};
```

### Example 4: Photo Upload & Gallery (PhotoGalleryScreen)

```typescript
import { PhotoService, StorageService } from '@/services';
import { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';

const [photos, setPhotos] = useState([]);
const [uploading, setUploading] = useState(false);

useEffect(() => {
  // Subscribe to nearby photos
  const unsubscribe = PhotoService.getInstance().subscribeToPhotos((allPhotos) => {
    // Filter by location if needed
    const nearbyPhotos = allPhotos.filter(photo => {
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        photo.location.latitude,
        photo.location.longitude
      );
      return distance <= 5; // Within 5 miles
    });
    setPhotos(nearbyPhotos);
  });

  return () => unsubscribe();
}, [userLocation]);

const handleUploadPhoto = async () => {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setUploading(true);

      // Upload to Storage
      const downloadUrl = await StorageService.getInstance().uploadRiderPhoto(
        currentUser.id,
        result.assets[0].uri,
        Date.now().toString()
      );

      // Create photo metadata
      await PhotoService.getInstance().createPhotoMetadata(
        currentUser.id,
        downloadUrl,
        {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          address: userLocation.address
        }
      );

      Alert.alert('Success', 'Photo uploaded!');
    }
  } catch (error) {
    Alert.alert('Error', 'Failed to upload photo.');
  } finally {
    setUploading(false);
  }
};

const handleLikePhoto = async (photoId) => {
  try {
    await PhotoService.getInstance().likePhoto(photoId, currentUser.id);
  } catch (error) {
    console.error('Error liking photo:', error);
  }
};
```

### Example 5: Notifications (NotificationCenter)

```typescript
import { NotificationService } from '@/services';
import { useEffect, useState } from 'react';

const [notifications, setNotifications] = useState([]);
const [unreadCount, setUnreadCount] = useState(0);

useEffect(() => {
  // Subscribe to unread notifications
  const unsubscribe = NotificationService.getInstance().subscribeToNotifications(
    currentUser.id,
    (newNotifications) => {
      setNotifications(newNotifications);
    },
    false // Get all notifications
  );

  // Get initial unread count
  NotificationService.getInstance().getUnreadCount(currentUser.id).then(count => {
    setUnreadCount(count);
  });

  return () => unsubscribe();
}, [currentUser.id]);

const handleNotificationPress = (notification) => {
  // Mark as read
  NotificationService.getInstance().markAsRead(currentUser.id, notification.id);

  // Navigate based on type
  switch (notification.type) {
    case 'ride_request':
      navigation.navigate('RideDetails', { 
        rideRequestId: notification.actionData.rideRequestId 
      });
      break;
    case 'ride_accepted':
      navigation.navigate('ChatThread', { 
        conversationId: notification.actionData.conversationId 
      });
      break;
    case 'new_message':
      navigation.navigate('ChatThread', { 
        conversationId: notification.actionData.conversationId 
      });
      break;
    default:
      break;
  }
};

const handleClearNotification = (notification) => {
  NotificationService.getInstance().deleteNotification(currentUser.id, notification.id);
};
```

## Important Notes

1. **Error Handling**: All services include error handling, but wrap calls in try-catch blocks in your components
2. **Real-time Unsubscribe**: Always unsubscribe from listeners in useEffect cleanup to prevent memory leaks
3. **Singleton Pattern**: Each service is a Singleton - use `getInstance()` to get the same instance across your app
4. **Firebase Credentials**: Make sure to configure `src/services/firebase.config.ts` with your Firebase project credentials
5. **User Context**: Store `currentUser` in AuthContext or Redux for easy access throughout the app
6. **Timestamps**: Services automatically convert Firestore timestamps to milliseconds for JavaScript Date compatibility

## Next Steps

1. Update `RiderHomeScreen` to integrate ride request creation
2. Create/Update `HostRequestsScreen` to show incoming requests
3. Update `ChatThreadScreen` with real-time messaging
4. Create `PhotoGalleryScreen` with map and photos
5. Add `NotificationCenter` screen or component
6. Configure Firebase project credentials
7. Test real-time features with multiple users
