class Ride {
  final String id;
  final String riderName;
  final double pickupLat;
  final double pickupLng;
  final double dropoffLat;
  final double dropoffLng;
  final String pickupAddress;
  final String dropoffAddress;
  final String status;
  final String createdAt;

  const Ride({
    required this.id,
    required this.riderName,
    required this.pickupLat,
    required this.pickupLng,
    required this.dropoffLat,
    required this.dropoffLng,
    required this.pickupAddress,
    required this.dropoffAddress,
    required this.status,
    required this.createdAt,
  });

  factory Ride.fromJson(Map<String, dynamic> j) => Ride(
        id: j['id'] ?? '',
        riderName: j['rider_name'] ?? '',
        pickupLat: (j['pickup_lat'] ?? 0).toDouble(),
        pickupLng: (j['pickup_lng'] ?? 0).toDouble(),
        dropoffLat: (j['dropoff_lat'] ?? 0).toDouble(),
        dropoffLng: (j['dropoff_lng'] ?? 0).toDouble(),
        pickupAddress: j['pickup_address'] ?? '',
        dropoffAddress: j['dropoff_address'] ?? '',
        status: j['status'] ?? 'pending',
        createdAt: j['created_at'] ?? '',
      );
}
