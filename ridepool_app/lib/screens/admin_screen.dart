import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../models/ride.dart';
import '../theme/app_theme.dart';
import '../widgets/stat_card.dart';

class AdminScreen extends StatefulWidget {
  const AdminScreen({super.key});
  @override
  State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> {
  List<Ride> _rides = [];
  bool _loading = false;
  String? _banner;

  static const _hourlyData = [3,2,1,1,3,8,18,35,52,47,38,40,43,39,34,37,45,58,62,54,41,29,18,9];
  static const _poolDist = [120, 185, 97, 42];
  static const _poolLabels = ['Solo', '2', '3', '4'];

  @override
  void initState() {
    super.initState();
    _loadRides();
  }

  Future<void> _loadRides() async {
    try {
      final data = await ApiService.get('/rides/') as List;
      setState(() => _rides = data.map((j) => Ride.fromJson(j)).toList());
    } catch (_) {}
  }

  Future<void> _runMatching() async {
    setState(() { _loading = true; _banner = null; });
    try {
      final res = await ApiService.post('/matching/pool', {});
      setState(() => _banner = 'Done — ${res['groups_formed']} groups, ${res['rides_pooled']} rides pooled.');
      await _loadRides();
    } catch (_) {
      setState(() => _banner = 'Error: backend unreachable');
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _reset() async {
    try {
      await ApiService.post('/matching/reset', {});
      await _loadRides();
      setState(() => _banner = null);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final matched = _rides.where((r) => r.status == 'matched').length;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Dashboard'),
        actions: [
          if (_loading)
            const Padding(padding: EdgeInsets.only(right: 16), child: Center(child: SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.purple))))
          else ...[
            IconButton(icon: const Icon(Icons.shuffle, color: AppColors.purple), tooltip: 'Run Matching', onPressed: _runMatching),
            IconButton(icon: const Icon(Icons.refresh, color: AppColors.muted), tooltip: 'Reset', onPressed: _reset),
          ],
        ],
      ),
      body: RefreshIndicator(
        color: AppColors.purple,
        backgroundColor: AppColors.surface,
        onRefresh: _loadRides,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (_banner != null) ...[
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.teal.withAlpha(20),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: AppColors.teal.withAlpha(80)),
                  ),
                  child: Text(_banner!, style: const TextStyle(color: AppColors.teal, fontSize: 13)),
                ),
                const SizedBox(height: 16),
              ],

              // Stats
              GridView.count(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisCount: 2,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 1.4,
                children: [
                  StatCard(label: 'Active Rides', value: '${_rides.where((r) => r.status == 'active').length + 3}', icon: Icons.directions_car, color: AppColors.purple),
                  StatCard(label: 'Drivers Online', value: '12', icon: Icons.people, color: AppColors.teal),
                  StatCard(label: 'Matches Today', value: '$matched', icon: Icons.shuffle, color: AppColors.purple),
                  StatCard(label: 'Distance Saved', value: '47 km', icon: Icons.route, color: AppColors.teal),
                ],
              ),
              const SizedBox(height: 24),

              // Line chart
              Text('RIDES PER HOUR', style: TextStyle(color: AppColors.muted, fontSize: 11, letterSpacing: 2)),
              const SizedBox(height: 10),
              Container(
                height: 180,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppColors.border),
                ),
                child: LineChart(LineChartData(
                  gridData: FlGridData(
                    show: true,
                    getDrawingHorizontalLine: (_) => const FlLine(color: Color(0x0CFFFFFF), strokeWidth: 1),
                    getDrawingVerticalLine: (_) => const FlLine(color: Colors.transparent),
                  ),
                  titlesData: FlTitlesData(
                    leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 28, getTitlesWidget: (v, _) => Text('${v.toInt()}', style: const TextStyle(color: AppColors.muted, fontSize: 9)))),
                    bottomTitles: AxisTitles(sideTitles: SideTitles(
                      showTitles: true,
                      interval: 4,
                      getTitlesWidget: (v, _) => Text('${v.toInt()}h', style: const TextStyle(color: AppColors.muted, fontSize: 9)),
                    )),
                    rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                    topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  ),
                  borderData: FlBorderData(show: false),
                  lineBarsData: [
                    LineChartBarData(
                      spots: _hourlyData.asMap().entries.map((e) => FlSpot(e.key.toDouble(), e.value.toDouble())).toList(),
                      isCurved: true,
                      color: AppColors.purple,
                      barWidth: 2.5,
                      dotData: const FlDotData(show: false),
                      belowBarData: BarAreaData(
                        show: true,
                        gradient: LinearGradient(
                          begin: Alignment.topCenter, end: Alignment.bottomCenter,
                          colors: [AppColors.purple.withAlpha(60), AppColors.purple.withAlpha(0)],
                        ),
                      ),
                    ),
                  ],
                )),
              ),
              const SizedBox(height: 16),

              // Bar chart
              Text('POOL SIZE DISTRIBUTION', style: TextStyle(color: AppColors.muted, fontSize: 11, letterSpacing: 2)),
              const SizedBox(height: 10),
              Container(
                height: 160,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppColors.border),
                ),
                child: BarChart(BarChartData(
                  gridData: FlGridData(
                    show: true,
                    getDrawingHorizontalLine: (_) => const FlLine(color: Color(0x0CFFFFFF), strokeWidth: 1),
                    getDrawingVerticalLine: (_) => const FlLine(color: Colors.transparent),
                  ),
                  titlesData: FlTitlesData(
                    bottomTitles: AxisTitles(sideTitles: SideTitles(
                      showTitles: true,
                      getTitlesWidget: (v, _) => Text(_poolLabels[v.toInt()], style: const TextStyle(color: AppColors.muted, fontSize: 11)),
                    )),
                    leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 28, getTitlesWidget: (v, _) => Text('${v.toInt()}', style: const TextStyle(color: AppColors.muted, fontSize: 9)))),
                    rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                    topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  ),
                  borderData: FlBorderData(show: false),
                  barGroups: _poolDist.asMap().entries.map((e) => BarChartGroupData(
                    x: e.key,
                    barRods: [BarChartRodData(toY: e.value.toDouble(), color: AppColors.teal, width: 28, borderRadius: const BorderRadius.vertical(top: Radius.circular(6)))],
                  )).toList(),
                )),
              ),
              const SizedBox(height: 24),

              // Ride queue
              Row(
                children: [
                  const Icon(Icons.access_time, color: AppColors.purple, size: 16),
                  const SizedBox(width: 8),
                  Text('LIVE REQUEST QUEUE', style: TextStyle(color: AppColors.muted, fontSize: 11, letterSpacing: 2)),
                ],
              ),
              const SizedBox(height: 10),
              if (_rides.isEmpty)
                const Center(child: Padding(padding: EdgeInsets.all(24), child: Text('No rides — pull to refresh', style: TextStyle(color: AppColors.muted))))
              else
                ..._rides.map((r) => _RideRow(ride: r)),
            ],
          ),
        ),
      ),
    );
  }
}

class _RideRow extends StatelessWidget {
  final Ride ride;
  const _RideRow({required this.ride});

  static const _colors = {
    'pending': AppColors.amber,
    'matched': AppColors.teal,
    'active': AppColors.purple,
    'completed': AppColors.muted,
  };

  @override
  Widget build(BuildContext context) {
    final c = _colors[ride.status] ?? AppColors.muted;
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(ride.riderName, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 14)),
              const SizedBox(height: 4),
              Text('${ride.pickupAddress} → ${ride.dropoffAddress}',
                  style: const TextStyle(color: AppColors.muted, fontSize: 12),
                  maxLines: 1, overflow: TextOverflow.ellipsis),
            ]),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: c.withAlpha(30),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(ride.status, style: TextStyle(color: c, fontSize: 11, fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
  }
}
