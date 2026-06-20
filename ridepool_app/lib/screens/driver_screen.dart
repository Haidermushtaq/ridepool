import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:latlong2/latlong.dart';
import '../theme/app_theme.dart';

class DriverScreen extends StatefulWidget {
  const DriverScreen({super.key});
  @override
  State<DriverScreen> createState() => _DriverScreenState();
}

class _DriverScreenState extends State<DriverScreen> {
  bool _online = false;

  static const _route = [
    LatLng(33.6844, 73.0479),
    LatLng(33.6888, 73.0551),
    LatLng(33.7100, 73.0700),
    LatLng(33.7201, 73.0784),
    LatLng(33.7294, 73.0931),
  ];

  final _passengers = [
    {'name': 'Ali Hassan', 'pickup': 'F-8 Markaz', 'dropoff': 'Blue Area', 'status': 'Picked up', 'color': AppColors.teal},
    {'name': 'Sara Khan', 'pickup': 'G-9 Markaz', 'dropoff': 'Jinnah Ave', 'status': 'En route', 'color': AppColors.purple},
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Driver Mode'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: GestureDetector(
              onTap: () => setState(() => _online = !_online),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                decoration: BoxDecoration(
                  color: (_online ? AppColors.teal : AppColors.danger).withAlpha(30),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: (_online ? AppColors.teal : AppColors.danger).withAlpha(80)),
                ),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Container(
                    width: 8, height: 8,
                    decoration: BoxDecoration(
                      color: _online ? AppColors.teal : AppColors.danger,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(_online ? 'Online' : 'Offline',
                      style: TextStyle(color: _online ? AppColors.teal : AppColors.danger, fontSize: 13, fontWeight: FontWeight.w600)),
                ]),
              ),
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Map
            SizedBox(
              height: 260,
              child: FlutterMap(
                options: const MapOptions(initialCenter: LatLng(33.6950, 73.0650), initialZoom: 13),
                children: [
                  TileLayer(urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'),
                  PolylineLayer(polylines: [
                    Polyline(points: _route, color: AppColors.purple, strokeWidth: 5),
                  ]),
                  MarkerLayer(markers: [
                    _marker(_route[0], AppColors.purple, Icons.directions_car),
                    _marker(_route[1], AppColors.amber, Icons.person_pin_circle),
                    _marker(_route[2], AppColors.amber, Icons.person_pin_circle),
                    _marker(_route.last, AppColors.teal, Icons.flag),
                  ]),
                ],
              ),
            ),

            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Toggle button
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () => setState(() => _online = !_online),
                      icon: Icon(
                        _online ? Icons.power_settings_new : Icons.power_settings_new,
                        color: _online ? AppColors.danger : AppColors.teal,
                      ),
                      label: Text(
                        _online ? 'Go Offline' : 'Go Online',
                        style: TextStyle(color: _online ? AppColors.danger : AppColors.teal),
                      ),
                      style: OutlinedButton.styleFrom(
                        side: BorderSide(color: _online ? AppColors.danger : AppColors.teal),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),

                  // Passengers
                  Text('PASSENGERS (${_passengers.length})',
                      style: const TextStyle(color: AppColors.muted, fontSize: 11, letterSpacing: 2)),
                  const SizedBox(height: 10),
                  ..._passengers.map((p) => Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: AppColors.surface,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppColors.border),
                        ),
                        child: Column(
                          children: [
                            Row(
                              children: [
                                Container(
                                  width: 36, height: 36,
                                  decoration: BoxDecoration(
                                    color: AppColors.purple.withAlpha(30),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.person, color: AppColors.purple, size: 20),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(p['name'] as String,
                                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: (p['color'] as Color).withAlpha(30),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(p['status'] as String,
                                      style: TextStyle(color: p['color'] as Color, fontSize: 12, fontWeight: FontWeight.w600)),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Expanded(child: Text('↑ ${p['pickup']}', style: const TextStyle(color: AppColors.muted, fontSize: 12))),
                                Expanded(child: Text('↓ ${p['dropoff']}', style: const TextStyle(color: AppColors.muted, fontSize: 12))),
                              ],
                            ),
                          ],
                        ),
                      )),

                  const SizedBox(height: 8),

                  // Earnings
                  Text("TODAY'S EARNINGS",
                      style: const TextStyle(color: AppColors.muted, fontSize: 11, letterSpacing: 2)),
                  const SizedBox(height: 10),
                  GridView.count(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisCount: 2,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 1.8,
                    children: [
                      _earningTile('Total', '₨ 2,840', AppColors.teal),
                      _earningTile('Trips', '8', AppColors.purple),
                      _earningTile('Pool Bonus', '₨ 320', AppColors.amber),
                      _earningTile('Online Hrs', '5.2 h', AppColors.muted),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Marker _marker(LatLng pos, Color color, IconData icon) => Marker(
        point: pos,
        width: 36, height: 36,
        child: Container(
          decoration: BoxDecoration(
            color: color, shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 2),
          ),
          child: Icon(icon, color: Colors.white, size: 18),
        ),
      );

  Widget _earningTile(String label, String value, Color color) => Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: AppColors.bg,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
          Text(label, style: const TextStyle(color: AppColors.muted, fontSize: 11)),
          const SizedBox(height: 4),
          Text(value, style: GoogleFonts.spaceGrotesk(color: color, fontSize: 18, fontWeight: FontWeight.w700)),
        ]),
      );
}
