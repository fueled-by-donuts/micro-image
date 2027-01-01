import 'dart:math' as math;

/// The ladder steps by 100px up to [_ladderCeiling]. Same values as the web
/// component's `srcset` ladder.
const _ladderStep = 100;

/// The widest width offered for a source of unknown size.
const _ladderCeiling = 1900;

/// The widths above [_ladderCeiling], for a source known to be that wide.
const _wideWidths = [2000, 2200, 2400, 2600, 2800, 3000, 3200, 3400, 3600, 3840];

/// Candidate widths, closed by the intrinsic width when it is known.
///
/// Mirrors `ladderWidths` in `packages/micro-image-markup/src/image.ts`;
/// both are pinned by `packages/micro-image-markup/src/vectors.json`. Using the
/// same widths means a Flutter app asks the proxy for widths the web already
/// asks for, instead of minting a cache entry per device size.
List<int> ladderWidths(int? intrinsicWidth) {
  final top = math.min(intrinsicWidth ?? _ladderCeiling, _wideWidths.last);
  return [
    for (var width = _ladderStep; width <= _ladderCeiling; width += _ladderStep)
      if (width < top) width,
    for (final width in _wideWidths)
      if (width < top) width,
    top,
  ];
}

/// The narrowest ladder width that covers [physicalWidth] pixels, or the
/// widest one when none does.
///
/// A browser makes this choice from `srcset`; Flutter has to make it itself.
/// [physicalWidth] is a logical width times the device pixel ratio, so it is a
/// float, and 400 × 3.0 can land a hair above 1200. Without the tolerance that
/// would select 1300 and double the proxy's work for nothing.
int ladderRung(double physicalWidth, int? intrinsicWidth) {
  final needed = (physicalWidth - 1e-6).ceil();
  final widths = ladderWidths(intrinsicWidth);
  return widths.firstWhere((width) => width >= needed, orElse: () => widths.last);
}
