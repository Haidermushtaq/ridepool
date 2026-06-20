import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:latlong2/latlong.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

class RiderScreen extends StatefulWidget {
  const RiderScreen({super.key});
  @override
  State<RiderScreen> createState() => _RiderScreenState();
}

class _RiderScreenState extends State<RiderScreen> {
  final _pickupCtrl = TextEditingController(text: 'F-8 Markaz, Islamabad');
  final _dropoffCtrl = TextEditingController(text: 'Blue Area, Islamabad');
  int _statusStep = -1;
  bool _loading = false;

  static const _islamabad = LatLng(33.6844, 73.0479);
  static const _drivers = [
    LatLng(33.6900, 73.0520),
    LatLng(33.6780, 73.0440),
    LatLng(33.6950, 73.0600),
  ];
  static const _driverNames = ['Kamran Ali · ★4.8 · 3 min', 'Bilal Siddiq · ★4.9 · 5 min', 'Zubair Khan · ★4.7 · 7 min'];
  static const _route = [
    LatLng(33.6844, 73.0479),
    LatLng(33.6920, 73.0560),
    LatLng(33.7100, 73.0700),
    LatLng(33.7201, 73.0784),
  ];
  static const _statusSteps = ['Finding Pool', 'Matched', 'Driver En Route', 'Arriving Soon'];

  Future<void> _findPool() async {
    setState(() { _loading = true; _statusStep = 0; });
    try {
      await ApiService.post('/rides/', {
        'rider_name': 'Demo Rider',
        'pickup_lat': 33.6844, 'pickup_lng': 73.0479,
        'dropoff_lat': 33.7201, 'dropoff_lng': 73.0784,
        'pickup_address': _pickupCtrl.text,
        'dropoff_address': _dropoffCtrl.text,
      });
    } catch (_) {}
    for (var i = 1; i < 3; i++) {
      await Future.delayed(const Duration(milliseconds: 1200));
      if (mounted) setState(() => _statusStep = i);
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  void dispose() {
    _pickupCtrl.dispose();
    _dropoffCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Book a Ride')),
      body: Column(
        children: [
          // Map
          SizedBox(
            height: 260,
            child: FlutterMap(
              options: const MapOptions(initialCenter: _islamabad, initialZoom: 13),
              children: [
                TileLayer(urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'),
                PolylineLayer(polylines: [
                  Polyline(points: _route, color: AppColors.purple, strokeWidth: 4),
                ]),
                MarkerLayer(markers: [
                  _buildMarker(_islamabad, AppColors.teal, Icons.location_on),
                  _buildMarker(_route.last, AppColors.danger, Icons.flag),
                  ..._drivers.map((d) => _buildMarker(d, AppColors.purple, Icons.directions_car)),
                ]),
              ],
            ),
          ),

          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  // Inputs
                  _inputField(_pickupCtrl, 'Pickup', Icons.location_on, AppColors.teal),
                  const SizedBox(height: 10),
                  _inputField(_dropoffCtrl, 'Drop-off', Icons.flag, AppColors.danger),
                  const SizedBox(height: 16),

                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: _loading ? null : _findPool,
                      icon: _loading
                          ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                          : const Icon(Icons.search),
                      label: Text(_loading ? 'Searching...' : 'Find Pool'),
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Fare card
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppColors.teal.withAlpha(60)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          const Text('Pool Fare', style: TextStyle(color: AppColors.muted, fontSize: 12)),
                          Text('₨ 180 – 240',
                              style: GoogleFonts.spaceGrotesk(color: AppColors.teal, fontSize: 22, fontWeight: FontWeight.w700)),
                        ]),
                        Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                          const Text('Solo Fare', style: TextStyle(color: AppColors.muted, fontSize: 12)),
                          Text('₨ 350',
                              style: GoogleFonts.spaceGrotesk(
                                  color: AppColors.muted, fontSize: 18,
                                  decoration: TextDecoration.lineThrough)),
                        ]),
                      ],
                    ),
                  ),

                  // Status
                  if (_statusStep >= 0) ...[
                    const SizedBox(height: 16),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: AppColors.border),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Ride Status',
                              style: GoogleFonts.spaceGrotesk(color: Colors.white, fontWeight: FontWeight.w600)),
                          const SizedBox(height: 12),
                          ..._statusSteps.asMap().entries.map((e) => Padding(
                                padding: const EdgeInsets.only(bottom: 10),
                                child: Row(
                                  children: [
                                    Container(
                                      width: 28, height: 28,
                                      decoration: BoxDecoration(
                                        color: e.key <= _statusStep ? AppColors.purple : AppColors.bg,
                                        shape: BoxShape.circle,
                                        border: Border.all(
                                          color: e.key <= _statusStep ? AppColors.purple : AppColors.muted,
                                        ),
                                      ),
                                      child: Center(
                                        child: e.key < _statusStep
                                            ? const Icon(Icons.check, size: 14, color: Colors.white)
                                            : Text('${e.key + 1}',
                                                style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                                      ),
                                    ),
                                    const SizedBox(width: 10),
                                    Text(e.value,
                                        style: TextStyle(
                                          color: e.key <= _statusStep ? Colors.white : AppColors.muted,
                                          fontWeight: e.key == _statusStep ? FontWeight.w600 : FontWeight.normal,
                                        )),
                                    if (e.key == _statusStep) ...[
                                      const SizedBox(width: 8),
                                      const SizedBox(width: 10, height: 10, child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.purple)),
                                    ],
                                  ],
                                ),
                              )),
                        ],
                      ),
                    ),
                  ],

                  // Nearby drivers
                  const SizedBox(height: 16),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text('NEARBY DRIVERS', style: TextStyle(color: AppColors.muted, fontSize: 11, letterSpacing: 2)),
                  ),
                  const SizedBox(height: 8),
                  ..._driverNames.map((d) => Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                        decoration: BoxDecoration(
                          color: AppColors.surface,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: AppColors.border),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 36, height: 36,
                              decoration: BoxDecoration(
                                color: AppColors.purple.withAlpha(30),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.directions_car, color: AppColors.purple, size: 18),
                            ),
                            const SizedBox(width: 12),
                            Expanded(child: Text(d, style: const TextStyle(color: Colors.white, fontSize: 13))),
                          ],
                        ),
                      )),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Marker _buildMarker(LatLng pos, Color color, IconData icon) => Marker(
        point: pos,
        width: 36, height: 36,
        child: Container(
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 2),
            boxShadow: [BoxShadow(color: color.withAlpha(100), blurRadius: 8)],
          ),
          child: Icon(icon, color: Colors.white, size: 18),
        ),
      );

  Widget _inputField(TextEditingController ctrl, String label, IconData icon, Color color) {
    return TextField(
      controller: ctrl,
      style: const TextStyle(color: Colors.white),
      decoration: InputDecoration(
        labelText: label,
        prefixIcon: Icon(icon, color: color, size: 20),
      ),
    );
  }
}
