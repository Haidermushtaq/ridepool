import 'dart:async';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

// ─── Models ──────────────────────────────────────────────────────────────────
class GraphNode {
  final String id, label;
  final double x, y;
  const GraphNode(this.id, this.label, this.x, this.y);
}

class GraphEdge {
  final String from, to;
  final int weight;
  const GraphEdge(this.from, this.to, this.weight);
}

class AlgoStep {
  final String currentNode;
  final List<String> visited;
  final Map<String, dynamic> distances;
  const AlgoStep(this.currentNode, this.visited, this.distances);
}

// ─── Graph Painter ────────────────────────────────────────────────────────────
class GraphPainter extends CustomPainter {
  final List<GraphNode> nodes;
  final List<GraphEdge> edges;
  final AlgoStep? step;
  final double scale;

  const GraphPainter({required this.nodes, required this.edges, this.step, this.scale = 1});

  @override
  void paint(Canvas canvas, Size size) {
    final nodeMap = {for (final n in nodes) n.id: n};

    // Draw edges
    for (final e in edges) {
      final a = nodeMap[e.from];
      final b = nodeMap[e.to];
      if (a == null || b == null) continue;
      final p = Paint()..color = const Color(0xFF2A2A4A)..strokeWidth = 1.5..style = PaintingStyle.stroke;
      canvas.drawLine(Offset(a.x * scale, a.y * scale), Offset(b.x * scale, b.y * scale), p);
      // Weight label
      final mx = (a.x + b.x) / 2 * scale;
      final my = (a.y + b.y) / 2 * scale;
      _drawText(canvas, '${e.weight}', Offset(mx, my - 8), AppColors.purple, 10);
    }

    // Draw nodes
    for (final n in nodes) {
      final isCurrent = step?.currentNode == n.id;
      final isVisited = step?.visited.contains(n.id) ?? false;

      Color fill, border;
      if (isCurrent) {
        fill = AppColors.amber;
        border = AppColors.amber;
      } else if (isVisited) {
        fill = AppColors.teal;
        border = AppColors.teal;
      } else {
        fill = AppColors.surface;
        border = const Color(0xFF444466);
      }

      final p = Paint()..color = fill..style = PaintingStyle.fill;
      final bp = Paint()..color = border..style = PaintingStyle.stroke..strokeWidth = 2;
      final center = Offset(n.x * scale, n.y * scale);
      canvas.drawCircle(center, 16 * scale, p);
      canvas.drawCircle(center, 16 * scale, bp);
      _drawText(canvas, n.label, center, isCurrent || isVisited ? Colors.black : Colors.white, 9 * scale);
    }
  }

  void _drawText(Canvas canvas, String text, Offset center, Color color, double size) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: TextStyle(color: color, fontSize: size, fontWeight: FontWeight.bold, fontFamily: 'monospace')),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, center - Offset(tp.width / 2, tp.height / 2));
  }

  @override
  bool shouldRepaint(GraphPainter old) => old.step != step;
}

// ─── Main Screen ─────────────────────────────────────────────────────────────
class AlgorithmScreen extends StatefulWidget {
  const AlgorithmScreen({super.key});
  @override
  State<AlgorithmScreen> createState() => _AlgorithmScreenState();
}

class _AlgorithmScreenState extends State<AlgorithmScreen> {
  List<GraphNode> _nodes = [];
  List<GraphEdge> _edges = [];
  List<AlgoStep> _steps = [];
  Map<String, dynamic>? _dpResult;
  List<dynamic>? _dpStops;
  int _stepIdx = 0;
  bool _playing = false;
  int _speedMs = 800;
  String? _error;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final demo = await ApiService.get('/algorithm/demo');
      final graph = demo['graph'];
      final ns = (graph['nodes'] as List).map((n) => GraphNode(n['id'], n['label'], (n['x'] as num).toDouble(), (n['y'] as num).toDouble())).toList();
      final es = (graph['edges'] as List).map((e) => GraphEdge(e['from'], e['to'], (e['weight'] as num).toInt())).toList();
      final ss = (demo['steps'] as List).map((s) => AlgoStep(s['current_node'], List<String>.from(s['visited']), s['distances'] as Map<String, dynamic>)).toList();
      setState(() { _nodes = ns; _edges = es; _steps = ss; });
    } catch (e) {
      setState(() => _error = 'Backend unreachable. Start uvicorn first.');
    }

    try {
      final dp = await ApiService.get('/algorithm/dp-demo');
      setState(() { _dpResult = dp['result']; _dpStops = dp['stops']; });
    } catch (_) {}
  }

  void _play() {
    setState(() => _playing = true);
    _timer = Timer.periodic(Duration(milliseconds: _speedMs), (_) {
      if (_stepIdx >= _steps.length - 1) {
        _timer?.cancel();
        setState(() => _playing = false);
      } else {
        setState(() => _stepIdx++);
      }
    });
  }

  void _pause() {
    _timer?.cancel();
    setState(() => _playing = false);
  }

  void _reset() {
    _timer?.cancel();
    setState(() { _playing = false; _stepIdx = 0; });
  }

  AlgoStep? get _currentStep => _steps.isEmpty ? null : _steps[_stepIdx];

  @override
  Widget build(BuildContext context) {
    final step = _currentStep;
    // Scale the 420x420 graph into a smaller canvas
    const graphSize = 280.0;
    const graphScale = graphSize / 420.0;

    return Scaffold(
      appBar: AppBar(title: const Text('Algorithm Visualizer')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_error != null)
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.danger.withAlpha(20),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppColors.danger.withAlpha(80)),
                ),
                child: Text(_error!, style: const TextStyle(color: AppColors.danger, fontSize: 13, fontFamily: 'monospace')),
              ),

            // ── Dijkstra Section ──────────────────────────────────────────
            Text('DIJKSTRA\'S ALGORITHM', style: TextStyle(color: AppColors.muted, fontSize: 11, letterSpacing: 2)),
            const SizedBox(height: 6),
            if (step != null)
              Text('Step ${_stepIdx + 1} / ${_steps.length}  ·  Processing: ${step.currentNode}',
                  style: const TextStyle(color: AppColors.purple, fontSize: 12, fontFamily: 'monospace')),
            const SizedBox(height: 12),

            // Progress bar
            if (_steps.isNotEmpty) ...[
              ClipRRect(
                borderRadius: BorderRadius.circular(2),
                child: LinearProgressIndicator(
                  value: (_stepIdx + 1) / _steps.length,
                  backgroundColor: AppColors.surface,
                  valueColor: const AlwaysStoppedAnimation(AppColors.purple),
                  minHeight: 4,
                ),
              ),
              const SizedBox(height: 12),
            ],

            // Graph + Distance table side by side
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Graph
                Container(
                  width: graphSize,
                  height: graphSize,
                  decoration: BoxDecoration(
                    color: AppColors.bg,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: _nodes.isEmpty
                      ? const Center(child: CircularProgressIndicator(color: AppColors.purple))
                      : CustomPaint(
                          painter: GraphPainter(nodes: _nodes, edges: _edges, step: step, scale: graphScale),
                        ),
                ),
                const SizedBox(width: 12),

                // Distances table
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: _nodes.isEmpty
                        ? const Text('—', style: TextStyle(color: AppColors.muted))
                        : Column(
                            children: [
                              Row(children: const [
                                Expanded(child: Text('Node', style: TextStyle(color: AppColors.muted, fontSize: 10, letterSpacing: 1))),
                                Expanded(child: Text('Dist', style: TextStyle(color: AppColors.muted, fontSize: 10, letterSpacing: 1))),
                              ]),
                              const Divider(color: AppColors.border, height: 10),
                              ..._nodes.take(8).map((n) {
                                final isCur = step?.currentNode == n.id;
                                final isVis = step?.visited.contains(n.id) ?? false;
                                final d = step?.distances[n.id];
                                final dStr = (d == null || d == -1) ? '∞' : '$d';
                                final color = isCur ? AppColors.amber : isVis ? AppColors.teal : AppColors.muted;
                                return Padding(
                                  padding: const EdgeInsets.symmetric(vertical: 3),
                                  child: Row(children: [
                                    Expanded(child: Text(n.label, style: TextStyle(color: color, fontSize: 11, fontFamily: 'monospace', fontWeight: isCur ? FontWeight.bold : FontWeight.normal))),
                                    Expanded(child: Text(dStr, style: TextStyle(color: color, fontSize: 11, fontFamily: 'monospace'))),
                                  ]),
                                );
                              }),
                            ],
                          ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),

            // Controls
            Row(
              children: [
                _ctrlBtn(Icons.replay, 'Reset', _reset, AppColors.muted),
                const SizedBox(width: 10),
                _ctrlBtn(
                  _playing ? Icons.pause : Icons.play_arrow,
                  _playing ? 'Pause' : 'Play',
                  _steps.isEmpty ? null : (_playing ? _pause : _play),
                  AppColors.purple,
                  filled: true,
                ),
                const SizedBox(width: 10),
                _ctrlBtn(Icons.skip_next, 'Next',
                    _steps.isEmpty || _stepIdx >= _steps.length - 1 ? null : () => setState(() => _stepIdx++),
                    AppColors.purple),
              ],
            ),
            const SizedBox(height: 10),
            Row(children: [
              const Text('Speed', style: TextStyle(color: AppColors.muted, fontSize: 12)),
              Expanded(
                child: Slider(
                  value: (2100 - _speedMs).toDouble(),
                  min: 100, max: 2000, divisions: 19,
                  activeColor: AppColors.purple,
                  inactiveColor: AppColors.surface,
                  onChanged: (v) => setState(() => _speedMs = (2100 - v).toInt()),
                ),
              ),
              Text('${(_speedMs / 1000).toStringAsFixed(1)}s', style: const TextStyle(color: AppColors.purple, fontSize: 12, fontFamily: 'monospace')),
            ]),

            // Legend
            Wrap(spacing: 16, children: [
              _legend(AppColors.amber, 'Current'),
              _legend(AppColors.teal, 'Visited'),
              _legend(AppColors.surface, 'Unvisited'),
            ]),

            const SizedBox(height: 28),

            // ── DP Section ────────────────────────────────────────────────
            Text('DP ROUTE OPTIMIZER', style: TextStyle(color: AppColors.muted, fontSize: 11, letterSpacing: 2)),
            const SizedBox(height: 4),
            const Text('Bitmask DP (Hamiltonian path) — optimal stop order for 4 riders',
                style: TextStyle(color: AppColors.muted, fontSize: 12)),
            const SizedBox(height: 12),

            if (_dpResult != null && _dpStops != null) ...[
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Input stops
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('INPUT', style: TextStyle(color: AppColors.muted, fontSize: 10, letterSpacing: 2)),
                        const SizedBox(height: 6),
                        ...(_dpStops!).asMap().entries.map((e) => _dpStopTile(e.key + 1, e.value['name'], AppColors.purple)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  // Optimal order
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('OPTIMAL ORDER', style: TextStyle(color: AppColors.muted, fontSize: 10, letterSpacing: 2)),
                        const SizedBox(height: 6),
                        ...(_dpResult!['order'] as List).asMap().entries.map((e) {
                          final segs = _dpResult!['segment_distances'] as List?;
                          final seg = (segs != null && e.key < segs.length) ? ' ${(segs[e.key] as num).toStringAsFixed(2)} km' : '';
                          return _dpStopTile(e.key + 1, '${e.value['name']}$seg', AppColors.teal);
                        }),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                decoration: BoxDecoration(
                  color: AppColors.teal.withAlpha(20),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppColors.teal.withAlpha(80)),
                ),
                child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                  const Text('Total Distance', style: TextStyle(color: AppColors.muted, fontSize: 14)),
                  Text('${(_dpResult!['total_distance'] as num).toStringAsFixed(2)} km',
                      style: GoogleFonts.spaceGrotesk(color: AppColors.teal, fontSize: 20, fontWeight: FontWeight.w700)),
                ]),
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.purple.withAlpha(15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Text(
                  'Complexity: O(2ⁿ · n²)\nn=4 → 16×16 = 256 sub-problems',
                  style: TextStyle(color: AppColors.muted, fontSize: 12, fontFamily: 'monospace'),
                ),
              ),
            ] else
              const Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: CircularProgressIndicator(color: AppColors.teal)),
              ),

            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _ctrlBtn(IconData icon, String label, VoidCallback? onTap, Color color, {bool filled = false}) {
    return GestureDetector(
      onTap: onTap,
      child: Opacity(
        opacity: onTap == null ? 0.4 : 1,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          decoration: BoxDecoration(
            color: filled ? color : color.withAlpha(25),
            borderRadius: BorderRadius.circular(10),
            border: filled ? null : Border.all(color: color.withAlpha(80)),
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(icon, color: filled ? Colors.white : color, size: 18),
            const SizedBox(width: 6),
            Text(label, style: TextStyle(color: filled ? Colors.white : color, fontSize: 13, fontWeight: FontWeight.w600)),
          ]),
        ),
      ),
    );
  }

  Widget _legend(Color color, String label) => Row(mainAxisSize: MainAxisSize.min, children: [
    Container(width: 12, height: 12, decoration: BoxDecoration(color: color, shape: BoxShape.circle, border: Border.all(color: AppColors.muted))),
    const SizedBox(width: 4),
    Text(label, style: const TextStyle(color: AppColors.muted, fontSize: 11)),
  ]);

  Widget _dpStopTile(int num, String name, Color color) => Container(
    margin: const EdgeInsets.only(bottom: 6),
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
    decoration: BoxDecoration(
      color: AppColors.bg,
      borderRadius: BorderRadius.circular(8),
      border: Border.all(color: color.withAlpha(60)),
    ),
    child: Row(children: [
      Container(
        width: 24, height: 24,
        decoration: BoxDecoration(color: color.withAlpha(30), shape: BoxShape.circle),
        child: Center(child: Text('$num', style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.bold))),
      ),
      const SizedBox(width: 8),
      Expanded(child: Text(name, style: const TextStyle(color: Colors.white, fontSize: 12), overflow: TextOverflow.ellipsis)),
    ]),
  );
}
