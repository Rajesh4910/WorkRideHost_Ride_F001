/**
 * Example: Host Handling Ride Requests
 * 
 * This demonstrates how to use RideRequestService and hooks
 * to manage ride requests on the Host Requests screen
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
} from 'react-native';
import { useHostPendingRides, useAcceptRideRequest, useDeclineRideRequest } from '@/hooks/useFirebase';
import { RideRequest } from '@/types/firebase';
import { colors, metrics } from '@/theme';

export function HostRequestsExample() {
  const hostId = 'host123'; // Replace with actual host ID from auth
  const { rides, loading } = useHostPendingRides(hostId);
  const { accept, loading: acceptLoading } = useAcceptRideRequest();
  const { decline, loading: declineLoading } = useDeclineRideRequest();

  const [selectedRide, setSelectedRide] = useState<RideRequest | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  const handleAccept = async () => {
    if (!selectedRide) return;

    try {
      await accept(selectedRide.id);
      Alert.alert('Success', `You accepted the ride request from ${selectedRide.riderName}`);
      setShowDetails(false);
      setSelectedRide(null);
      // Rider will receive notification automatically
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to accept ride');
    }
  };

  const handleDecline = async () => {
    if (!selectedRide) return;

    try {
      await decline(selectedRide.id, declineReason || 'Driver declined the request');
      Alert.alert('Success', 'You declined the ride request');
      setShowDetails(false);
      setSelectedRide(null);
      setDeclineReason('');
      // Rider will receive notification automatically
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to decline ride');
    }
  };

  const handleSelectRide = (ride: RideRequest) => {
    setSelectedRide(ride);
    setShowDetails(true);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.brand} />
        <Text style={{ marginTop: metrics.m, color: '#666' }}>Loading requests...</Text>
      </View>
    );
  }

  if (rides.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 16, color: '#999' }}>No pending ride requests</Text>
        <Text style={{ color: '#ccc', marginTop: metrics.sm }}>
          New requests will appear here
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: metrics.m }}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: metrics.m }}>
        Pending Requests ({rides.length})
      </Text>

      <FlatList
        data={rides}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            style={{
              backgroundColor: '#f9f9f9',
              padding: metrics.m,
              marginBottom: metrics.m,
              borderRadius: 12,
              borderLeftWidth: 4,
              borderLeftColor: colors.brand,
              elevation: 2,
            }}
            onPress={() => handleSelectRide(item)}
          >
            {/* Rider Info */}
            <View style={{ marginBottom: metrics.sm }}>
              <Text style={{ fontSize: 16, fontWeight: 'bold' }}>
                {item.riderName}
              </Text>
              <Text style={{ color: '#666', fontSize: 12, marginTop: 4 }}>
                Requested at {new Date(item.createdAt).toLocaleTimeString()}
              </Text>
            </View>

            {/* Route Info */}
            <View style={{ marginVertical: metrics.sm }}>
              <View style={{ flexDirection: 'row', marginBottom: metrics.sm }}>
                <Text style={{ color: '#0E7C66', fontWeight: 'bold', width: 24 }}>
                  📍
                </Text>
                <Text style={{ flex: 1, color: '#333' }}>{item.startLocation}</Text>
              </View>
              <View style={{ flexDirection: 'row' }}>
                <Text style={{ color: '#0E7C66', fontWeight: 'bold', width: 24 }}>
                  🚩
                </Text>
                <Text style={{ flex: 1, color: '#333' }}>{item.endLocation}</Text>
              </View>
            </View>

            {/* Trip Details */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                backgroundColor: '#f0f0f0',
                padding: metrics.sm,
                borderRadius: 8,
                marginVertical: metrics.sm,
              }}
            >
              <View>
                <Text style={{ color: '#999', fontSize: 12 }}>Distance</Text>
                <Text style={{ fontWeight: 'bold' }}>
                  {item.distance.toFixed(1)} km
                </Text>
              </View>
              <View>
                <Text style={{ color: '#999', fontSize: 12 }}>Estimated Fare</Text>
                <Text style={{ fontWeight: 'bold', color: colors.brand }}>
                  €{item.estimatedFare.toFixed(2)}
                </Text>
              </View>
              <View>
                <Text style={{ color: '#999', fontSize: 12 }}>Ride Time</Text>
                <Text style={{ fontWeight: 'bold' }}>
                  {new Date(item.rideDate).toLocaleTimeString()}
                </Text>
              </View>
            </View>

            <Text style={{ color: '#0066cc', fontSize: 12, marginTop: metrics.sm }}>
              Tap for details →
            </Text>
          </Pressable>
        )}
        scrollEnabled={true}
      />

      {/* Details Modal */}
      <Modal visible={showDetails} transparent animationType="slide">
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: 'white',
              maxHeight: '90%',
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: metrics.lg,
            }}
          >
            {selectedRide && (
              <View>
                {/* Close Button */}
                <Pressable
                  style={{
                    alignSelf: 'flex-end',
                    padding: metrics.sm,
                    marginBottom: metrics.m,
                  }}
                  onPress={() => setShowDetails(false)}
                >
                  <Text style={{ fontSize: 20, fontWeight: 'bold' }}>✕</Text>
                </Pressable>

                {/* Rider Info */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginBottom: metrics.lg,
                    paddingBottom: metrics.m,
                    borderBottomWidth: 1,
                    borderBottomColor: '#eee',
                  }}
                >
                  <View
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      backgroundColor: colors.brand,
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginRight: metrics.m,
                    }}
                  >
                    <Text style={{ color: 'white', fontWeight: 'bold' }}>
                      {selectedRide.riderName[0]}
                    </Text>
                  </View>
                  <View>
                    <Text style={{ fontSize: 16, fontWeight: 'bold' }}>
                      {selectedRide.riderName}
                    </Text>
                    <Text style={{ color: '#666' }}>⭐ 4.8 (245 trips)</Text>
                  </View>
                </View>

                {/* Route Details */}
                <View style={{ marginBottom: metrics.lg }}>
                  <Text style={{ fontWeight: 'bold', marginBottom: metrics.sm }}>
                    Route Details
                  </Text>
                  <View style={{ backgroundColor: '#f5f5f5', padding: metrics.m, borderRadius: 8 }}>
                    <View style={{ flexDirection: 'row', marginBottom: metrics.m }}>
                      <Text style={{ color: '#0E7C66', fontWeight: 'bold', marginRight: metrics.m }}>
                        📍
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: '#999', fontSize: 12 }}>Pickup</Text>
                        <Text style={{ fontWeight: '500' }}>
                          {selectedRide.startLocation}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', marginBottom: metrics.m }}>
                      <Text style={{ color: '#0E7C66', fontWeight: 'bold', marginRight: metrics.m }}>
                        🚩
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: '#999', fontSize: 12 }}>Dropoff</Text>
                        <Text style={{ fontWeight: '500' }}>
                          {selectedRide.endLocation}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Trip Info */}
                <View style={{ marginBottom: metrics.lg }}>
                  <Text style={{ fontWeight: 'bold', marginBottom: metrics.sm }}>
                    Trip Information
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-around',
                      backgroundColor: '#f5f5f5',
                      padding: metrics.m,
                      borderRadius: 8,
                    }}
                  >
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ color: '#999', fontSize: 12 }}>Distance</Text>
                      <Text style={{ fontWeight: 'bold', marginTop: 4 }}>
                        {selectedRide.distance.toFixed(1)} km
                      </Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ color: '#999', fontSize: 12 }}>Est. Fare</Text>
                      <Text style={{ fontWeight: 'bold', color: colors.brand, marginTop: 4 }}>
                        €{selectedRide.estimatedFare.toFixed(2)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ color: '#999', fontSize: 12 }}>Ride Time</Text>
                      <Text style={{ fontWeight: 'bold', marginTop: 4 }}>
                        {new Date(selectedRide.rideDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Decline Reason (if declining) */}
                {declineReason !== '' && (
                  <View style={{ marginBottom: metrics.lg }}>
                    <Text style={{ fontWeight: 'bold', marginBottom: metrics.sm }}>
                      Decline Reason
                    </Text>
                    <View
                      style={{
                        borderWidth: 1,
                        borderColor: '#ddd',
                        borderRadius: 8,
                        padding: metrics.m,
                        minHeight: 80,
                      }}
                    >
                      <Text
                        placeholder="Optional: Why are you declining this request?"
                        placeholderTextColor="#999"
                        value={declineReason}
                        onChangeText={setDeclineReason}
                        multiline
                        style={{ color: '#333' }}
                      >
                        {declineReason}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Action Buttons */}
                <View style={{ gap: metrics.m }}>
                  <Pressable
                    style={{
                      backgroundColor: colors.brand,
                      padding: metrics.m,
                      borderRadius: 8,
                    }}
                    onPress={handleAccept}
                    disabled={acceptLoading}
                  >
                    {acceptLoading ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text
                        style={{
                          color: 'white',
                          textAlign: 'center',
                          fontWeight: 'bold',
                          fontSize: 16,
                        }}
                      >
                        Accept Request
                      </Text>
                    )}
                  </Pressable>

                  <Pressable
                    style={{
                      borderWidth: 2,
                      borderColor: '#ff4444',
                      padding: metrics.m,
                      borderRadius: 8,
                    }}
                    onPress={() => {
                      if (declineReason === '') {
                        setDeclineReason('placeholder'); // Show reason field
                      } else {
                        handleDecline();
                      }
                    }}
                    disabled={declineLoading}
                  >
                    {declineLoading ? (
                      <ActivityIndicator color="#ff4444" />
                    ) : (
                      <Text
                        style={{
                          color: '#ff4444',
                          textAlign: 'center',
                          fontWeight: 'bold',
                          fontSize: 16,
                        }}
                      >
                        {declineReason === '' ? 'Decline Request' : 'Confirm Decline'}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

/**
 * Usage Notes:
 * 
 * 1. Replace hostId with actual host ID from auth context
 * 2. Hook automatically subscribes to real-time pending rides
 * 3. Accepting/declining automatically sends notifications to rider
 * 4. Use navigation to show rider profile or map
 * 5. Add chat initiation after accepting
 * 6. Show driver rating and reviews
 * 7. Add ability to call or message rider before accepting
 * 8. Show estimated arrival time
 * 9. Add navigation preview for both locations
 * 10. Handle accept/decline errors with proper user feedback
 */
