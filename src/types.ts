export type UserRole = 'customer' | 'driver' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  createdAt: string;
}

export type DriverStatus = 'pending' | 'approved' | 'rejected';

export interface DriverProfile {
  uid: string;
  status: DriverStatus;
  licenseUrl: string;
  carDocsUrl: string;
  carModel: string;
  carNumber: string;
  baseFare: number;
  chargePerKm: number;
  isAvailable: boolean;
  currentLocation?: {
    lat: number;
    lng: number;
  };
  updatedAt: string;
}

export type BookingStatus = 'requested' | 'accepted' | 'rejected' | 'started' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  customerId: string;
  driverId: string;
  status: BookingStatus;
  pickupLocation: string;
  dropoffLocation: string;
  scheduledAt: string;
  createdAt: string;
  estimatedFare: number;
}
