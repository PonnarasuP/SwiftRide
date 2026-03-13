import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  onSnapshot,
  addDoc,
  updateDoc,
  serverTimestamp,
  getDocs
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, DriverProfile, Booking, UserRole, DriverStatus, BookingStatus } from './types';
import { Button, Input, Card, Badge, cn } from './components/UI';
import { 
  Car, 
  User, 
  ShieldCheck, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  LogOut, 
  Menu, 
  X,
  ChevronRight,
  AlertCircle,
  FileText,
  DollarSign,
  Navigation
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

// --- Components ---

const Navbar = ({ user, onLogout, onRoleSwitch }: { user: UserProfile | null, onLogout: () => void, onRoleSwitch: (role: UserRole) => void }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white">
            <Car size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight">SwiftRide</span>
        </div>

        <div className="hidden items-center gap-6 md:flex">
          {user && (
            <>
              <button onClick={() => onRoleSwitch('customer')} className="text-sm font-medium hover:text-zinc-600">Book Ride</button>
              <button onClick={() => onRoleSwitch('driver')} className="text-sm font-medium hover:text-zinc-600">Driver Portal</button>
              {user.role === 'admin' && (
                <button onClick={() => onRoleSwitch('admin')} className="text-sm font-medium hover:text-zinc-600">Admin</button>
              )}
              <div className="flex items-center gap-3 border-l border-zinc-200 pl-6">
                <img src={user.photoURL} alt="" className="h-8 w-8 rounded-full" />
                <div className="flex flex-col">
                  <span className="text-xs font-semibold">{user.displayName}</span>
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500">{user.role}</span>
                </div>
                <button onClick={onLogout} className="text-zinc-400 hover:text-zinc-900">
                  <LogOut size={18} />
                </button>
              </div>
            </>
          )}
        </div>

        <button className="md:hidden" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <X /> : <Menu />}
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute left-0 right-0 border-b border-zinc-200 bg-white p-4 md:hidden"
          >
            <div className="flex flex-col gap-4">
              <button onClick={() => { onRoleSwitch('customer'); setIsOpen(false); }} className="text-left font-medium">Book Ride</button>
              <button onClick={() => { onRoleSwitch('driver'); setIsOpen(false); }} className="text-left font-medium">Driver Portal</button>
              {user?.role === 'admin' && (
                <button onClick={() => { onRoleSwitch('admin'); setIsOpen(false); }} className="text-left font-medium">Admin</button>
              )}
              <hr />
              <button onClick={onLogout} className="flex items-center gap-2 text-red-600 font-medium">
                <LogOut size={18} /> Logout
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

// --- Views ---

const LoginView = ({ onLogin }: { onLogin: () => void }) => (
  <div className="flex min-h-[80vh] flex-col items-center justify-center px-4">
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-md text-center"
    >
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-black text-white shadow-2xl">
        <Car size={40} />
      </div>
      <h1 className="mb-2 text-4xl font-bold tracking-tight">Welcome to SwiftRide</h1>
      <p className="mb-8 text-zinc-500">The safest and fastest way to get around the city.</p>
      <Button size="lg" className="w-full gap-3" onClick={onLogin}>
        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" className="h-5 w-5" />
        Continue with Google
      </Button>
    </motion.div>
  </div>
);

const DriverRegistration = ({ user, onComplete }: { user: UserProfile, onComplete: () => void }) => {
  const [formData, setFormData] = useState({
    carModel: '',
    carNumber: '',
    baseFare: 50,
    chargePerKm: 15,
    licenseUrl: 'https://picsum.photos/seed/license/400/300',
    carDocsUrl: 'https://picsum.photos/seed/docs/400/300',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await setDoc(doc(db, 'drivers', user.uid), {
        uid: user.uid,
        status: 'pending',
        ...formData,
        isAvailable: false,
        updatedAt: new Date().toISOString()
      });
      onComplete();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Card>
        <h2 className="mb-6 text-2xl font-bold">Become a SwiftRide Driver</h2>
        <p className="mb-8 text-zinc-500">Please provide your vehicle details and upload the required documents for verification.</p>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Car Model</label>
              <Input 
                required 
                placeholder="e.g. Toyota Camry 2022" 
                value={formData.carModel}
                onChange={e => setFormData({...formData, carModel: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Car Number</label>
              <Input 
                required 
                placeholder="e.g. ABC-1234" 
                value={formData.carNumber}
                onChange={e => setFormData({...formData, carNumber: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Base Fare ($)</label>
              <Input 
                type="number" 
                required 
                value={formData.baseFare}
                onChange={e => setFormData({...formData, baseFare: Number(e.target.value)})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Charge per KM ($)</label>
              <Input 
                type="number" 
                required 
                value={formData.chargePerKm}
                onChange={e => setFormData({...formData, chargePerKm: Number(e.target.value)})}
              />
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Driving License</label>
              <div className="aspect-video overflow-hidden rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50">
                <img src={formData.licenseUrl} alt="License" className="h-full w-full object-cover opacity-50" />
              </div>
              <p className="text-[10px] text-zinc-400">Mandatory: Clear photo of your valid driving license.</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Car Documents</label>
              <div className="aspect-video overflow-hidden rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50">
                <img src={formData.carDocsUrl} alt="Docs" className="h-full w-full object-cover opacity-50" />
              </div>
              <p className="text-[10px] text-zinc-400">Mandatory: Registration and insurance documents.</p>
            </div>
          </div>

          <Button type="submit" className="w-full" isLoading={loading}>
            Submit for Verification
          </Button>
        </form>
      </Card>
    </div>
  );
};

const AdminDashboard = () => {
  const [pendingDrivers, setPendingDrivers] = useState<DriverProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'drivers'), where('status', '==', 'pending'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPendingDrivers(snapshot.docs.map(doc => doc.data() as DriverProfile));
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleAction = async (uid: string, status: DriverStatus) => {
    try {
      await updateDoc(doc(db, 'drivers', uid), { status, updatedAt: new Date().toISOString() });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h2 className="mb-8 text-3xl font-bold tracking-tight">Admin Approval Queue</h2>
      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-black border-t-transparent" />
        </div>
      ) : pendingDrivers.length === 0 ? (
        <Card className="flex flex-col items-center py-12 text-center">
          <CheckCircle2 size={48} className="mb-4 text-emerald-500" />
          <h3 className="text-xl font-semibold">All caught up!</h3>
          <p className="text-zinc-500">No pending driver applications at the moment.</p>
        </Card>
      ) : (
        <div className="grid gap-6">
          {pendingDrivers.map(driver => (
            <Card key={driver.uid} className="flex flex-col gap-6 md:flex-row md:items-center">
              <div className="flex flex-1 gap-4">
                <div className="h-16 w-16 overflow-hidden rounded-xl bg-zinc-100">
                  <img src={driver.licenseUrl} alt="" className="h-full w-full object-cover" />
                </div>
                <div>
                  <h3 className="font-bold">{driver.carModel}</h3>
                  <p className="text-sm text-zinc-500">{driver.carNumber}</p>
                  <div className="mt-2 flex gap-2">
                    <Badge>${driver.baseFare} Base</Badge>
                    <Badge>${driver.chargePerKm}/km</Badge>
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="text-red-600 hover:bg-red-50" onClick={() => handleAction(driver.uid, 'rejected')}>
                  Reject
                </Button>
                <Button onClick={() => handleAction(driver.uid, 'approved')}>
                  Approve Driver
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const CustomerDashboard = ({ user }: { user: UserProfile }) => {
  const [drivers, setDrivers] = useState<DriverProfile[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [selectedDriver, setSelectedDriver] = useState<DriverProfile | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const qDrivers = query(collection(db, 'drivers'), where('status', '==', 'approved'), where('isAvailable', '==', true));
    const unsubDrivers = onSnapshot(qDrivers, (snapshot) => {
      setDrivers(snapshot.docs.map(doc => doc.data() as DriverProfile));
    });

    const qBookings = query(collection(db, 'bookings'), where('customerId', '==', user.uid));
    const unsubBookings = onSnapshot(qBookings, (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
    });

    return () => { unsubDrivers(); unsubBookings(); };
  }, [user.uid]);

  const handleBook = async () => {
    if (!selectedDriver || !pickup || !dropoff) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'bookings'), {
        customerId: user.uid,
        driverId: selectedDriver.uid,
        status: 'requested',
        pickupLocation: pickup,
        dropoffLocation: dropoff,
        scheduledAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        estimatedFare: selectedDriver.baseFare + (selectedDriver.chargePerKm * 10) // Mock 10km
      });
      setSelectedDriver(null);
      setPickup('');
      setDropoff('');
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <Card className="relative overflow-hidden p-0">
            <div className="h-96 w-full bg-zinc-100">
              {/* Mock Map */}
              <div className="flex h-full flex-col items-center justify-center text-zinc-400">
                <Navigation size={48} className="mb-4 animate-pulse" />
                <p className="font-medium">Map Integration Active</p>
                <p className="text-xs">Finding nearby drivers...</p>
              </div>
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex flex-col gap-3 md:flex-row">
              <Input 
                placeholder="Pickup Location" 
                className="bg-white/90 backdrop-blur" 
                value={pickup}
                onChange={e => setPickup(e.target.value)}
              />
              <Input 
                placeholder="Where to?" 
                className="bg-white/90 backdrop-blur" 
                value={dropoff}
                onChange={e => setDropoff(e.target.value)}
              />
            </div>
          </Card>

          <div>
            <h3 className="mb-4 text-xl font-bold">Available Drivers</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {drivers.length === 0 ? (
                <div className="col-span-full py-12 text-center text-zinc-500">
                  No drivers available right now. Try again later.
                </div>
              ) : (
                drivers.map(driver => (
                  <Card 
                    key={driver.uid} 
                    className={cn(
                      "cursor-pointer transition-all hover:border-black",
                      selectedDriver?.uid === driver.uid && "border-black ring-1 ring-black"
                    )}
                    onClick={() => setSelectedDriver(driver)}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-full bg-zinc-100 flex items-center justify-center">
                          <Car size={24} />
                        </div>
                        <div>
                          <h4 className="font-bold">{driver.carModel}</h4>
                          <p className="text-xs text-zinc-500">{driver.carNumber}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">${driver.baseFare}</p>
                        <p className="text-[10px] text-zinc-500">+${driver.chargePerKm}/km</p>
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      variant={selectedDriver?.uid === driver.uid ? 'primary' : 'outline'}
                      onClick={(e) => { e.stopPropagation(); setSelectedDriver(driver); }}
                    >
                      Select Driver
                    </Button>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <Card>
            <h3 className="mb-4 text-xl font-bold">Booking Details</h3>
            {selectedDriver ? (
              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Driver</span>
                  <span className="font-medium">{selectedDriver.carModel}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Estimated Fare</span>
                  <span className="font-bold text-lg">${selectedDriver.baseFare + (selectedDriver.chargePerKm * 10)}</span>
                </div>
                <Button className="w-full" size="lg" onClick={handleBook} isLoading={loading}>
                  Confirm Booking
                </Button>
              </div>
            ) : (
              <p className="text-center text-sm text-zinc-500 py-8">Select a driver to see booking details.</p>
            )}
          </Card>

          <div>
            <h3 className="mb-4 text-xl font-bold">Recent Rides</h3>
            <div className="space-y-4">
              {bookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(booking => (
                <Card key={booking.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant={
                      booking.status === 'completed' ? 'success' : 
                      booking.status === 'requested' ? 'warning' :
                      booking.status === 'cancelled' || booking.status === 'rejected' ? 'danger' : 'default'
                    }>
                      {booking.status}
                    </Badge>
                    <span className="text-[10px] text-zinc-400">{format(new Date(booking.createdAt), 'MMM d, h:mm a')}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin size={14} className="text-zinc-400" />
                      <span className="truncate">{booking.pickupLocation}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <ChevronRight size={14} className="text-zinc-400" />
                      <span className="truncate">{booking.dropoffLocation}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DriverDashboard = ({ user }: { user: UserProfile }) => {
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubProfile = onSnapshot(doc(db, 'drivers', user.uid), (doc) => {
      if (doc.exists()) setProfile(doc.data() as DriverProfile);
      setLoading(false);
    });

    const q = query(collection(db, 'bookings'), where('driverId', '==', user.uid));
    const unsubRequests = onSnapshot(q, (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
    });

    return () => { unsubProfile(); unsubRequests(); };
  }, [user.uid]);

  const toggleAvailability = async () => {
    if (!profile) return;
    await updateDoc(doc(db, 'drivers', user.uid), { isAvailable: !profile.isAvailable });
  };

  const handleBookingAction = async (id: string, status: BookingStatus) => {
    await updateDoc(doc(db, 'bookings', id), { status });
  };

  if (loading) return <div className="flex h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-black border-t-transparent" /></div>;

  if (!profile) return <DriverRegistration user={user} onComplete={() => {}} />;

  if (profile.status === 'pending') {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
        <Clock size={64} className="mb-6 text-amber-500" />
        <h2 className="text-3xl font-bold">Verification in Progress</h2>
        <p className="mt-2 text-zinc-500">Our admins are reviewing your documents. We'll notify you once approved.</p>
      </div>
    );
  }

  if (profile.status === 'rejected') {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
        <XCircle size={64} className="mb-6 text-red-500" />
        <h2 className="text-3xl font-bold">Application Rejected</h2>
        <p className="mt-2 text-zinc-500">Unfortunately, your application was not approved. Please contact support.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Driver Dashboard</h2>
          <p className="text-zinc-500">Manage your rides and availability.</p>
        </div>
        <Card className="flex items-center gap-4 py-3">
          <span className="text-sm font-medium">Status: {profile.isAvailable ? 'Online' : 'Offline'}</span>
          <button 
            onClick={toggleAvailability}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none",
              profile.isAvailable ? 'bg-emerald-500' : 'bg-zinc-200'
            )}
          >
            <span className={cn(
              "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
              profile.isAvailable ? 'translate-x-6' : 'translate-x-1'
            )} />
          </button>
        </Card>
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-2">
          <h3 className="mb-6 text-xl font-bold">Ride Requests</h3>
          <div className="space-y-4">
            {requests.filter(r => r.status !== 'completed' && r.status !== 'cancelled' && r.status !== 'rejected').length === 0 ? (
              <Card className="py-12 text-center text-zinc-500">
                No active ride requests.
              </Card>
            ) : (
              requests.filter(r => r.status !== 'completed' && r.status !== 'cancelled' && r.status !== 'rejected').map(request => (
                <Card key={request.id} className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={request.status === 'requested' ? 'warning' : 'success'}>{request.status}</Badge>
                      <span className="text-xs text-zinc-400">{format(new Date(request.createdAt), 'h:mm a')}</span>
                    </div>
                    <div className="grid gap-1">
                      <div className="flex items-center gap-2 text-sm">
                        <div className="h-2 w-2 rounded-full bg-emerald-500" />
                        <span className="font-medium">{request.pickupLocation}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <div className="h-2 w-2 rounded-full bg-red-500" />
                        <span className="font-medium">{request.dropoffLocation}</span>
                      </div>
                    </div>
                    <p className="text-lg font-bold">${request.estimatedFare}</p>
                  </div>
                  <div className="flex gap-2">
                    {request.status === 'requested' && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => handleBookingAction(request.id, 'rejected')}>Decline</Button>
                        <Button size="sm" onClick={() => handleBookingAction(request.id, 'accepted')}>Accept</Button>
                      </>
                    )}
                    {request.status === 'accepted' && (
                      <Button size="sm" onClick={() => handleBookingAction(request.id, 'started')}>Start Trip</Button>
                    )}
                    {request.status === 'started' && (
                      <Button size="sm" variant="primary" onClick={() => handleBookingAction(request.id, 'completed')}>Complete Trip</Button>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <h4 className="mb-4 font-bold">Vehicle Info</h4>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">Model</span>
                <span>{profile.carModel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Number</span>
                <span>{profile.carNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Base Fare</span>
                <span>${profile.baseFare}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Per KM</span>
                <span>${profile.chargePerKm}</span>
              </div>
            </div>
          </Card>
          
          <Card className="bg-black text-white">
            <h4 className="mb-2 font-bold">Earnings Today</h4>
            <p className="text-3xl font-bold">$0.00</p>
            <p className="mt-1 text-xs text-zinc-400">0 completed trips</p>
          </Card>
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<UserRole>('customer');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          const existingUser = userDoc.data() as UserProfile;
          if (firebaseUser.email === 'arthi.eaglenewz@gmail.com' && existingUser.role !== 'admin') {
            await updateDoc(doc(db, 'users', firebaseUser.uid), { role: 'admin' });
            setUser({ ...existingUser, role: 'admin' });
          } else {
            setUser(existingUser);
          }
        } else {
          const role: UserRole = firebaseUser.email === 'arthi.eaglenewz@gmail.com' ? 'admin' : 'customer';
          const newUser: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'User',
            photoURL: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${firebaseUser.displayName}`,
            role: role,
            createdAt: new Date().toISOString()
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
          setUser(newUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error(error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-50">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-black border-t-transparent" />
          <p className="text-sm font-medium text-zinc-500">Loading SwiftRide...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginView onLogin={handleLogin} />;

  return (
    <div className="min-h-screen bg-zinc-50">
      <Navbar user={user} onLogout={handleLogout} onRoleSwitch={setView} />
      
      <main>
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {view === 'customer' && <CustomerDashboard user={user} />}
            {view === 'driver' && <DriverDashboard user={user} />}
            {view === 'admin' && user.role === 'admin' && <AdminDashboard />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="mt-20 border-t border-zinc-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Car size={20} />
            <span className="font-bold">SwiftRide</span>
          </div>
          <p className="text-sm text-zinc-500">© 2026 SwiftRide Taxi. All rights reserved.</p>
          <div className="mt-4 flex justify-center gap-6 text-xs font-medium text-zinc-400">
            <a href="#" className="hover:text-zinc-900">Privacy Policy</a>
            <a href="#" className="hover:text-zinc-900">Terms of Service</a>
            <a href="#" className="hover:text-zinc-900">Safety Center</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
