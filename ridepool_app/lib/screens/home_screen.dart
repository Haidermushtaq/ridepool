import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../theme/app_theme.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with TickerProviderStateMixin {
  late AnimationController _heroCtrl;
  late Animation<double> _fadeAnim;

  @override
  void initState() {
    super.initState();
    _heroCtrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 900));
    _fadeAnim = CurvedAnimation(parent: _heroCtrl, curve: Curves.easeOut);
    _heroCtrl.forward();
  }

  @override
  void dispose() {
    _heroCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: FadeTransition(
            opacity: _fadeAnim,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Badge
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                  decoration: BoxDecoration(
                    color: AppColors.purple.withAlpha(30),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: AppColors.purple.withAlpha(80)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.bolt, color: AppColors.purple, size: 14),
                      const SizedBox(width: 6),
                      Text('DAA Semester Project',
                          style: const TextStyle(color: AppColors.purple, fontSize: 12)),
                    ],
                  ),
                ),
                const SizedBox(height: 24),

                // Hero title
                Text(
                  'Smart Rides,',
                  style: GoogleFonts.spaceGrotesk(
                    color: Colors.white,
                    fontSize: 38,
                    fontWeight: FontWeight.w700,
                    height: 1.1,
                  ),
                ),
                ShaderMask(
                  shaderCallback: (b) => const LinearGradient(
                    colors: [AppColors.purple, AppColors.teal],
                  ).createShader(b),
                  child: Text(
                    'Shared Routes',
                    style: GoogleFonts.spaceGrotesk(
                      color: Colors.white,
                      fontSize: 38,
                      fontWeight: FontWeight.w700,
                      height: 1.1,
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                const Text(
                  'Intelligent carpooling powered by Dijkstra\'s shortest path, greedy rider matching, and DP route optimization.',
                  style: TextStyle(color: AppColors.muted, fontSize: 15, height: 1.6),
                ),
                const SizedBox(height: 32),

                // CTA Buttons
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () =>
                            DefaultTabController.of(context).animateTo(1),
                        icon: const Icon(Icons.directions_car, size: 18),
                        label: const Text('Book Ride'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () =>
                            DefaultTabController.of(context).animateTo(2),
                        icon: const Icon(Icons.drive_eta, size: 18, color: AppColors.teal),
                        label: const Text('Drive', style: TextStyle(color: AppColors.teal)),
                        style: OutlinedButton.styleFrom(
                          side: const BorderSide(color: AppColors.teal, width: 1),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 32),

                // Stats grid
                Text(
                  'PLATFORM METRICS',
                  style: TextStyle(
                    color: AppColors.muted,
                    fontSize: 11,
                    letterSpacing: 2,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 12),
                GridView.count(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  crossAxisCount: 2,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  childAspectRatio: 1.4,
                  children: const [
                    _StatTile(label: 'Total Rides', value: '12,847', icon: Icons.directions_car, color: AppColors.purple),
                    _StatTile(label: 'CO₂ Saved', value: '4,320 kg', icon: Icons.eco, color: AppColors.teal),
                    _StatTile(label: 'Avg Wait', value: '4 min', icon: Icons.timer, color: AppColors.amber),
                    _StatTile(label: 'Active Pools', value: '218', icon: Icons.people, color: AppColors.purple),
                  ],
                ),
                const SizedBox(height: 32),

                // How it works
                Text(
                  'HOW IT WORKS',
                  style: TextStyle(
                    color: AppColors.muted,
                    fontSize: 11,
                    letterSpacing: 2,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 12),
                ..._steps.map((s) => _StepCard(step: s)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

const _steps = [
  _Step('01', Icons.location_on, 'Set Your Route',
      'Enter pickup and drop-off. Our system finds nearby riders going the same way.', AppColors.purple),
  _Step('02', Icons.people, 'Get Matched',
      'Greedy algorithm groups riders within 2.5 km, cutting fare by up to 40%.', AppColors.teal),
  _Step('03', Icons.route, 'Optimal Route',
      'Dijkstra + Bitmask DP finds the fastest stop order for everyone.', AppColors.danger),
];

class _Step {
  final String num;
  final IconData icon;
  final String title;
  final String desc;
  final Color color;
  const _Step(this.num, this.icon, this.title, this.desc, this.color);
}

class _StepCard extends StatelessWidget {
  final _Step step;
  const _StepCard({required this.step});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: step.color.withAlpha(40)),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: step.color.withAlpha(30),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(step.icon, color: step.color, size: 22),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(step.title,
                    style: GoogleFonts.spaceGrotesk(
                        color: Colors.white, fontWeight: FontWeight.w600, fontSize: 15)),
                const SizedBox(height: 4),
                Text(step.desc,
                    style: const TextStyle(color: AppColors.muted, fontSize: 12, height: 1.5)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;
  const _StatTile({required this.label, required this.value, required this.icon, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color.withAlpha(50)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: color, size: 22),
          const SizedBox(height: 8),
          Text(value,
              style: GoogleFonts.spaceGrotesk(
                  color: color, fontSize: 20, fontWeight: FontWeight.w700)),
          Text(label, style: const TextStyle(color: AppColors.muted, fontSize: 11)),
        ],
      ),
    );
  }
}
