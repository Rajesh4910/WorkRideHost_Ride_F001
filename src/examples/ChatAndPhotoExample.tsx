/**
 * Example: Chat and Photo Upload
 * 
 * This demonstrates how to use ChatService, PhotoService and hooks
 * to handle messaging and photo uploads during a ride
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  useChatMessages,
  useSendMessage,
  useRidePhotos,
  useUploadPhoto,
} from '@/hooks/useFirebase';
import { ChatMessage, Photo, RideRequest } from '@/types/firebase';
import { colors, metrics } from '@/theme';

interface ChatScreenExampleProps {
  rideRequestId: string;
  currentUserId: string;
  currentUserName: string;
  currentUserPhoto?: string;
  otherUserId: string;
  otherUserName: string;
  rideDetails: RideRequest;
}

export function ChatAndPhotoExample({
  rideRequestId,
  currentUserId,
  currentUserName,
  currentUserPhoto,
  otherUserId,
  otherUserName,
  rideDetails,
}: ChatScreenExampleProps) {
  // Chat hooks
  const { messages, loading: chatLoading } = useChatMessages(rideRequestId);
  const { send, loading: sendLoading, error: sendError } = useSendMessage();

  // Photo hooks
  const { photos, loading: photosLoading } = useRidePhotos(rideRequestId);
  const { uploadFromURI, loading: uploadLoading, error: uploadError } =
    useUploadPhoto();

  // Local state
  const [messageText, setMessageText] = useState('');
  const [showPhotos, setShowPhotos] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    if (messages.length > 0) {
      flatListRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!messageText.trim()) return;

    try {
      await send(
        rideRequestId,
        currentUserId,
        currentUserName,
        currentUserPhoto,
        otherUserId,
        otherUserName,
        messageText
      );
      setMessageText('');
    } catch (error) {
      Alert.alert('Error', 'Failed to send message');
    }
  };

  const handleUploadPhoto = async (photoUri: string) => {
    try {
      // Get current location (if available)
      // For now, use ride location coordinates
      const photo = await uploadFromURI(
        currentUserId,
        rideDetails.riderId === currentUserId ? 'rider' : 'host',
        rideRequestId,
        photoUri,
        rideDetails.startLatitude, // Or get current location
        rideDetails.startLongitude
      );

      Alert.alert('Success', 'Photo uploaded successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to upload photo');
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isCurrentUser = item.senderId === currentUserId;

    return (
      <View
        style={{
          flexDirection: isCurrentUser ? 'row-reverse' : 'row',
          marginVertical: metrics.sm,
          paddingHorizontal: metrics.m,
          alignItems: 'flex-end',
        }}
      >
        {/* Avatar */}
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: colors.brand,
            justifyContent: 'center',
            alignItems: 'center',
            marginHorizontal: metrics.sm,
          }}
        >
          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 12 }}>
            {item.senderName[0]}
          </Text>
        </View>

        {/* Message Bubble */}
        <View
          style={{
            maxWidth: '70%',
            backgroundColor: isCurrentUser ? colors.brand : '#f0f0f0',
            padding: metrics.m,
            borderRadius: 12,
            borderBottomLeftRadius: isCurrentUser ? 12 : 0,
            borderBottomRightRadius: isCurrentUser ? 0 : 12,
          }}
        >
          <Text
            style={{
              color: isCurrentUser ? 'white' : '#333',
              fontSize: 14,
            }}
          >
            {item.message}
          </Text>
          <Text
            style={{
              color: isCurrentUser ? 'rgba(255,255,255,0.7)' : '#999',
              fontSize: 11,
              marginTop: metrics.xs,
            }}
          >
            {new Date(item.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
  };

  const renderPhoto = ({ item }: { item: Photo }) => (
    <View
      style={{
        width: '48%',
        marginRight: '2%',
        marginBottom: metrics.m,
        borderRadius: 8,
        overflow: 'hidden',
      }}
    >
      <Image
        source={{ uri: item.imageUrl }}
        style={{ width: '100%', aspectRatio: 1 }}
        resizeMode="cover"
      />
      <View
        style={{
          padding: metrics.sm,
          backgroundColor: '#f5f5f5',
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: 'bold', marginBottom: 4 }}>
          {item.userType === 'rider' ? '🚗 Rider' : '👤 Driver'}
        </Text>
        <Text style={{ fontSize: 10, color: '#666' }}>
          {new Date(item.uploadedAt).toLocaleString()}
        </Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <View style={{ flex: 1, backgroundColor: 'white' }}>
        {/* Header */}
        <View
          style={{
            backgroundColor: colors.brand,
            padding: metrics.m,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View>
            <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>
              Chat with {otherUserName}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
              {rideDetails.startLocation} → {rideDetails.endLocation}
            </Text>
          </View>
          <Pressable
            onPress={() => setShowPhotos(!showPhotos)}
            style={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              padding: metrics.sm,
              borderRadius: 6,
            }}
          >
            <Text style={{ color: 'white', fontWeight: 'bold' }}>
              📷 {photos.length}
            </Text>
          </Pressable>
        </View>

        {/* Photos Section */}
        {showPhotos && (
          <ScrollView
            style={{
              maxHeight: '40%',
              backgroundColor: '#fafafa',
              paddingVertical: metrics.m,
              paddingHorizontal: metrics.m,
              borderBottomWidth: 1,
              borderBottomColor: '#eee',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
              }}
            >
              {photosLoading ? (
                <ActivityIndicator color={colors.brand} />
              ) : photos.length === 0 ? (
                <Text style={{ color: '#999' }}>No photos yet</Text>
              ) : (
                <FlatList
                  data={photos}
                  renderItem={renderPhoto}
                  keyExtractor={(item) => item.id}
                  numColumns={2}
                  scrollEnabled={false}
                  columnWrapperStyle={{ justifyContent: 'space-between' }}
                />
              )}
            </View>

            <Pressable
              style={{
                backgroundColor: colors.brand,
                padding: metrics.m,
                borderRadius: 8,
                marginTop: metrics.m,
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onPress={() => {
                // TODO: Implement image picker
                // For now, just show the intent
                Alert.alert('Photo Upload', 'Image picker would open here');
              }}
              disabled={uploadLoading}
            >
              {uploadLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Text style={{ color: 'white', fontWeight: 'bold', marginRight: metrics.sm }}>
                    📷
                  </Text>
                  <Text style={{ color: 'white', fontWeight: 'bold' }}>
                    Upload Photo
                  </Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        )}

        {/* Messages List */}
        {chatLoading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.brand} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: '#999' }}>No messages yet</Text>
                <Text style={{ color: '#ccc', marginTop: metrics.sm }}>
                  Start the conversation!
                </Text>
              </View>
            }
            onEndReachedThreshold={0.1}
            scrollEnabled={true}
            nestedScrollEnabled={true}
          />
        )}

        {/* Message Input */}
        <View
          style={{
            paddingVertical: metrics.m,
            paddingHorizontal: metrics.m,
            borderTopWidth: 1,
            borderTopColor: '#eee',
            backgroundColor: 'white',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              gap: metrics.sm,
            }}
          >
            {/* Photo Button */}
            <Pressable
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: '#f0f0f0',
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onPress={() => {
                Alert.alert('Photo Upload', 'Image picker would open here');
                // TODO: Implement image picker
              }}
            >
              <Text style={{ fontSize: 20 }}>📷</Text>
            </Pressable>

            {/* Text Input */}
            <TextInput
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#ddd',
                borderRadius: 20,
                paddingHorizontal: metrics.m,
                paddingVertical: metrics.sm,
                backgroundColor: '#f5f5f5',
                color: '#333',
                maxHeight: 100,
              }}
              placeholder="Type a message..."
              placeholderTextColor="#999"
              value={messageText}
              onChangeText={setMessageText}
              multiline
              editable={!sendLoading}
            />

            {/* Send Button */}
            <Pressable
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.brand,
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onPress={handleSendMessage}
              disabled={sendLoading || !messageText.trim()}
            >
              {sendLoading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text style={{ fontSize: 20 }}>➤</Text>
              )}
            </Pressable>
          </View>

          {sendError && (
            <Text style={{ color: '#ff4444', marginTop: metrics.sm, fontSize: 12 }}>
              {sendError}
            </Text>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/**
 * Usage Notes:
 * 
 * 1. Integrate with actual image picker library (react-native-image-picker)
 * 2. Add location tracking for photos if needed
 * 3. Implement proper error handling and retry logic
 * 4. Add support for typing indicators
 * 5. Add message delivery status indicators
 * 6. Add ability to share location with other user
 * 7. Show photo gallery in expandable view
 * 8. Add ability to delete photos
 * 9. Implement push notifications for new messages
 * 10. Add ability to call directly from chat
 * 11. Add support for video messages
 * 12. Add encryption for sensitive messages
 * 13. Add message timestamps and read receipts
 * 14. Add ability to edit/delete messages
 */
