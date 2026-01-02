/**
 * Example: Create Ride Request from Rider Home
 * 
 * This demonstrates how to use RideRequestService and hooks
 * to request a ride from the Rider Home screen
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  TextInput,
} from 'react-native';
import { RideRequestService } from '@/services/RideRequestServiceNew';
import { colors, metrics } from '@/theme';

interface AvailableHost {
  id: string;
  name: string;
  photo?: string;
  rating: number;
  baseRate: number;
}

interface SelectedRide {
  hostId: string;
  hostName: string;
  startLocation: string;
  endLocation: string;
  distance: number;
  estimatedFare: number;
  rideDate: Date;
}

export function RiderRequestRideExample() {
  const [availableHosts, setAvailableHosts] = useState<AvailableHost[]>([]);
  const [selectedRide, setSelectedRide] = useState<SelectedRide | null>(null);
  const [loading, setLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Replace with actual user data from auth context
  const currentUser = {
    id: 'rider123',
    name: 'John Doe',
    photo: 'https://...',
  };

  // Replace with actual selected locations
  const selectedLocations = {
    start: {
      address: '123 Main St, Dublin',
      latitude: 53.3498,
      longitude: -6.2603,
    },
    end: {
      address: 'Airport, Dublin',
      latitude: 53.4285,
      longitude: -6.2431,
    },
  };

  // Calculate distance (example)
  const calculateDistance = () => {
    const lat1 = selectedLocations.start.latitude;
    const lon1 = selectedLocations.start.longitude;
    const lat2 = selectedLocations.end.latitude;
    const lon2 = selectedLocations.end.longitude;

    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };

  // Calculate fare based on distance and rate
  const calculateFare = (distance: number, baseRate: number) => {
    return distance * baseRate;
  };

  // Example: Get available hosts (mock data)
  const fetchAvailableHosts = async () => {
    setLoading(true);
    try {
      // In real app, fetch from API or Firestore
      const mockHosts: AvailableHost[] = [
        {
          id: 'host1',
          name: 'Driver 1',
          photo: undefined,
          rating: 4.8,
          baseRate: 1.5,
        },
        {
          id: 'host2',
          name: 'Driver 2',
          photo: undefined,
          rating: 4.6,
          baseRate: 1.4,
        },
        {
          id: 'host3',
          name: 'Driver 3',
          photo: undefined,
          rating: 4.9,
          baseRate: 1.6,
        },
      ];
      setAvailableHosts(mockHosts);
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch available drivers');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHost = (host: AvailableHost) => {
    const distance = calculateDistance();
    const estimatedFare = calculateFare(distance, host.baseRate);

    setSelectedRide({
      hostId: host.id,
      hostName: host.name,
      startLocation: selectedLocations.start.address,
      endLocation: selectedLocations.end.address,
      distance,
      estimatedFare,
      rideDate: new Date(),
    });

    setShowConfirmation(true);
  };

  const handleConfirmRequest = async () => {
    if (!selectedRide) return;

    setLoading(true);
    try {
      const rideRequest = await RideRequestService.createRideRequest(
        currentUser.id, // riderId
        currentUser.name, // riderName
        currentUser.photo, // riderPhoto
        selectedRide.hostId, // hostId
        selectedRide.startLocation, // startLocation
        selectedRide.endLocation, // endLocation
        selectedLocations.start.latitude, // startLatitude
        selectedLocations.start.longitude, // startLongitude
        selectedLocations.end.latitude, // endLatitude
        selectedLocations.end.longitude, // endLongitude
        selectedRide.distance, // distance
        selectedRide.estimatedFare, // estimatedFare
        selectedRide.rideDate // rideDate
      );

      Alert.alert(
        'Success',
        `Ride request sent to ${selectedRide.hostName}. Waiting for acceptance...`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowConfirmation(false);
              setSelectedRide(null);
              // Navigate to ride tracking screen
              // navigation.navigate('RideTracking', { rideRequestId: rideRequest.id });
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create ride request');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: metrics.m }}>
      {/* Locations Display */}
      <View style={{ marginBottom: metrics.lg }}>
        <Text style={{ fontSize: 16, fontWeight: 'bold' }}>
          From: {selectedLocations.start.address}
        </Text>
        <Text style={{ fontSize: 16, fontWeight: 'bold', marginTop: metrics.sm }}>
          To: {selectedLocations.end.address}
        </Text>
      </View>

      {/* Get Available Hosts Button */}
      <Pressable
        style={{
          backgroundColor: colors.brand,
          padding: metrics.m,
          borderRadius: 8,
          marginBottom: metrics.lg,
        }}
        onPress={fetchAvailableHosts}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
            Find Available Drivers
          </Text>
        )}
      </Pressable>

      {/* Available Hosts List */}
      {availableHosts.length > 0 && (
        <FlatList
          data={availableHosts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const distance = calculateDistance();
            const fare = calculateFare(distance, item.baseRate);
            return (
              <Pressable
                style={{
                  backgroundColor: '#f5f5f5',
                  padding: metrics.m,
                  marginBottom: metrics.sm,
                  borderRadius: 8,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
                onPress={() => handleSelectHost(item)}
              >
                <View>
                  <Text style={{ fontWeight: 'bold' }}>{item.name}</Text>
                  <Text style={{ color: '#666', fontSize: 12 }}>
                    Rating: {item.rating} ⭐
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontWeight: 'bold', color: colors.brand }}>
                    €{fare.toFixed(2)}
                  </Text>
                  <Text style={{ color: '#666', fontSize: 12 }}>
                    {distance.toFixed(1)} km
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* Confirmation Modal */}
      <Modal visible={showConfirmation} transparent animationType="slide">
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
              padding: metrics.lg,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: metrics.m }}>
              Confirm Ride Request
            </Text>

            {selectedRide && (
              <View>
                <View style={{ marginBottom: metrics.m }}>
                  <Text style={{ fontWeight: 'bold' }}>Driver: {selectedRide.hostName}</Text>
                  <Text style={{ color: '#666' }}>
                    From: {selectedRide.startLocation}
                  </Text>
                  <Text style={{ color: '#666' }}>To: {selectedRide.endLocation}</Text>
                  <Text style={{ color: '#666', marginTop: metrics.sm }}>
                    Distance: {selectedRide.distance.toFixed(1)} km
                  </Text>
                  <Text
                    style={{
                      fontWeight: 'bold',
                      fontSize: 16,
                      color: colors.brand,
                      marginTop: metrics.m,
                    }}
                  >
                    Estimated Fare: €{selectedRide.estimatedFare.toFixed(2)}
                  </Text>
                </View>

                <Pressable
                  style={{
                    backgroundColor: colors.brand,
                    padding: metrics.m,
                    borderRadius: 8,
                    marginBottom: metrics.sm,
                  }}
                  onPress={handleConfirmRequest}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text
                      style={{
                        color: 'white',
                        textAlign: 'center',
                        fontWeight: 'bold',
                      }}
                    >
                      Request Ride
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  style={{
                    padding: metrics.m,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#ccc',
                  }}
                  onPress={() => setShowConfirmation(false)}
                >
                  <Text style={{ textAlign: 'center', color: '#666' }}>Cancel</Text>
                </Pressable>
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
 * 1. Replace currentUser data with actual auth context
 * 2. Replace selectedLocations with actual selected pickup/dropoff
 * 3. Replace fetchAvailableHosts with actual API/Firestore call
 * 4. Add navigation for ride tracking after successful request
 * 5. Add error boundary for production
 * 6. Add proper TypeScript types for all data
 * 7. Handle network errors and timeouts
 * 8. Add loading states for better UX
 * 9. Show estimated arrival time from driver
 * 10. Add promo codes and payment options
 */
