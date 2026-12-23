//! Removes the scans of a progressive JPEG that an eighth-scale decode ignores: a port of
//! apps/cache's jpeg-scans.ts, which says why the pixels stay identical. Section numbers
//! refer to ITU-T T.81 (1992).
use std::ops::Range;

const SOF2: u8 = 0xc2;
const DHT: u8 = 0xc4;
const EOI: u8 = 0xd9;
const SOS: u8 = 0xda;
const DRI: u8 = 0xdd;

/// Longest end-of-band run one symbol can carry: EOB14 with 14 set bits (G.1.2.2).
const MAX_EOB_RUN: usize = 32767;

/// apps/cache gives up on a file past these, to protect its event loop. Matched here so that
/// both answer such a file alike.
const MAX_SCANS: usize = 100;
const MAX_MARKERS: usize = 500_000;

struct Component {
    id: u8,
    h: usize,
    v: usize,
}

struct Scan {
    bytes: Range<usize>,
    /// The scan's first component. An AC scan has no other (G.1.1.1.1).
    component: u8,
    is_ac: bool,
}

struct Jpeg {
    width: usize,
    height: usize,
    components: Vec<Component>,
    scans: Vec<Scan>,
    /// Offset of the EOI marker.
    end: usize,
}

fn word(buf: &[u8], at: usize) -> Option<usize> {
    Some(u16::from_be_bytes(buf.get(at..at + 2)?.try_into().unwrap()) as usize)
}

/// Offset of the first marker after entropy-coded data. `None` when the data is cut off or
/// `budget` runs out.
fn end_of_entropy_data(buf: &[u8], from: usize, budget: &mut usize) -> Option<usize> {
    let find = |from: usize| Some(from + memchr::memchr(0xff, buf.get(from..)?)?);
    let mut at = find(from)?;
    loop {
        *budget = budget.checked_sub(1)?;
        match *buf.get(at + 1)? {
            // fill byte before a marker (B.1.1.2)
            0xff => at += 1,
            // stuffed zero (B.1.1.5) or restart marker: still inside the scan
            0 | 0xd0..=0xd7 => at = find(at + 2)?,
            _ => return Some(at),
        }
    }
}

/// `None` for anything that is not a complete progressive JPEG whose scans deliver every
/// coefficient at full precision. libjpeg estimates missing coefficients from neighbouring
/// blocks, so an incomplete file decodes differently once scans are removed.
fn parse(buf: &[u8]) -> Option<Jpeg> {
    if word(buf, 0)? != 0xffd8 {
        return None;
    }
    let mut frame: Option<(usize, usize, Vec<Component>)> = None;
    let mut scans = Vec::new();
    // Per component, the lowest bit still missing from each coefficient; -1 is unseen.
    let mut missing: Vec<(u8, [i8; 64])> = Vec::new();
    let mut budget = MAX_MARKERS;
    let mut at = 2;

    loop {
        budget = budget.checked_sub(1)?;
        if *buf.get(at)? != 0xff {
            return None;
        }
        let marker = *buf.get(at + 1)?;
        if marker == EOI {
            let complete = missing.iter().all(|(_, bits)| bits.iter().all(|&b| b == 0));
            let (width, height, components) = frame?;
            return (!scans.is_empty() && complete).then_some(Jpeg {
                width,
                height,
                components,
                scans,
                end: at,
            });
        }

        // Lengths count their own two bytes but not the marker (B.1.1.4)
        let length = word(buf, at + 2)?;
        let next = at + 2 + length;
        if length < 2 || next > buf.len() {
            return None;
        }

        match marker {
            SOF2 => {
                // B.2.2: Lf(2) P(1) Y(2) X(2) Nf(1), then Ci(1) Hi|Vi(1) Tqi(1) per component
                let count = if length >= 8 { buf[at + 9] as usize } else { 0 };
                if frame.is_some() || count == 0 || length != 8 + 3 * count {
                    return None;
                }
                let components: Vec<_> = buf[at + 10..next]
                    .as_chunks::<3>()
                    .0
                    .iter()
                    .map(|c| Component {
                        id: c[0],
                        h: (c[1] >> 4) as usize,
                        v: (c[1] & 15) as usize,
                    })
                    .collect();
                let (height, width) = (word(buf, at + 5)?, word(buf, at + 7)?);
                if width == 0 || height == 0 || components.iter().any(|c| c.h == 0 || c.v == 0) {
                    return None;
                }
                missing = components.iter().map(|c| (c.id, [-1; 64])).collect();
                frame = Some((width, height, components));
            }
            // any other frame type, or arithmetic coding
            0xc0..=0xcf if marker != DHT && marker != 0xc8 => return None,
            SOS => {
                // B.2.3: Ls(2) Ns(1), then Csj(1) Tdj|Taj(1) per component, then
                // Ss(1) Se(1) Ah|Al(1)
                let count = *buf.get(at + 4)? as usize;
                let end = end_of_entropy_data(buf, next, &mut budget)?;
                if frame.is_none()
                    || scans.len() == MAX_SCANS
                    || count == 0
                    || length != 6 + 2 * count
                {
                    return None;
                }
                let band = &buf[at + 5 + 2 * count..next];
                let (first, last) = (band[0] as usize, band[1] as usize);
                if last > 63 || first > last {
                    return None;
                }
                for selector in buf[at + 5..].as_chunks::<2>().0.iter().take(count) {
                    let (_, bits) = missing.iter_mut().find(|(id, _)| *id == selector[0])?;
                    bits[first..=last].fill((band[2] & 15) as i8);
                }
                scans.push(Scan {
                    bytes: at..end,
                    component: buf[at + 5],
                    is_ac: first > 0,
                });
                at = end;
                continue;
            }
            _ => {}
        }
        at = next;
    }
}

impl Jpeg {
    fn max_sampling(&self) -> (usize, usize) {
        let max = |of: fn(&Component) -> usize| self.components.iter().map(of).max().unwrap();
        (max(|c| c.h), max(|c| c.v))
    }

    /// True when libjpeg decodes this component to one pixel per block at 1/8 scale. It gives
    /// a component stored at lower resolution a larger inverse DCT instead of upsampling it
    /// (`jpeg_core_output_dimensions` in libjpeg-turbo's jdmaster.c).
    fn uses_only_dc(&self, component: &Component) -> bool {
        let (h, v) = self.max_sampling();
        h % (component.h * 2) != 0 || v % (component.v * 2) != 0
    }

    /// A scan that sets every AC coefficient of a component to zero, in a few bytes. Without
    /// it libjpeg smooths the DC values across blocks to hide that they never arrived.
    fn zero_ac_scan(&self, component: &Component, out: &mut Vec<u8>) {
        let (h, v) = self.max_sampling();
        // Blocks in a scan of a single component (A.1.1, A.2.2)
        let across = (self.width * component.h).div_ceil(h).div_ceil(8);
        let down = (self.height * component.v).div_ceil(v).div_ceil(8);
        let blocks = across * down;

        // Symbol EOBn covers 2^n blocks plus the value of the n bits after it (G.1.2.2).
        // The full runs get the code 0 and the remainder the code 10.
        let mut bits = Vec::new();
        for _ in 0..blocks / MAX_EOB_RUN {
            bits.push(0);
            bits.extend([1; 14]);
        }
        let remainder = blocks % MAX_EOB_RUN;
        let exponent = remainder.checked_ilog2().unwrap_or(0);
        if remainder > 0 {
            bits.extend([1, 0]);
            bits.extend((0..exponent).rev().map(|n| (remainder >> n & 1) as u8));
        }

        out.extend([0xff, DRI, 0, 4, 0, 0]);
        // AC table 0, with one 1-bit code and one 2-bit code: EOB14, then EOBn
        out.extend([0xff, DHT, 0, 21, 0x10, 1, 1]);
        out.extend([0; 14]);
        out.extend([0xe0, (exponent as u8) << 4]);
        out.extend([0xff, SOS, 0, 8, 1, component.id, 0, 1, 63, 0]);
        for chunk in bits.chunks(8) {
            // the last byte is padded with ones (F.1.2.3)
            let byte = (0..8).fold(0, |byte, i| byte << 1 | chunk.get(i).unwrap_or(&1));
            out.push(byte);
            if byte == 0xff {
                out.push(0);
            }
        }
    }
}

/// The same JPEG without the scans a 1/8 decode never reads, or `None` when there is nothing
/// to remove. At any other scale every scan contributes to the pixels.
pub fn drop_unused(buf: &[u8]) -> Option<Vec<u8>> {
    let jpeg = parse(buf)?;
    let unused: Vec<_> = jpeg
        .components
        .iter()
        .filter(|component| jpeg.uses_only_dc(component))
        .collect();

    let mut out = Vec::new();
    let mut kept = 0;
    for scan in &jpeg.scans {
        if scan.is_ac && unused.iter().any(|c| c.id == scan.component) {
            out.extend_from_slice(&buf[kept..scan.bytes.start]);
            kept = scan.bytes.end;
        }
    }
    out.extend_from_slice(&buf[kept..jpeg.end]);
    for component in unused {
        jpeg.zero_ac_scan(component, &mut out);
    }
    out.extend_from_slice(&buf[jpeg.end..]);
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// SOI, a one-component 8x8 progressive frame, a DC scan, an AC scan, EOI.
    fn tiny() -> Vec<u8> {
        let mut jpeg = vec![0xff, 0xd8];
        jpeg.extend([0xff, SOF2, 0, 11, 8, 0, 8, 0, 8, 1, 1, 0x11, 0]);
        jpeg.extend([0xff, SOS, 0, 8, 1, 1, 0, 0, 0, 0, 0x55]);
        jpeg.extend([0xff, SOS, 0, 8, 1, 1, 0, 1, 63, 0, 0xff, 0, 0x77, 0x66]);
        jpeg.extend([0xff, EOI]);
        jpeg
    }

    #[test]
    fn replaces_the_ac_scan_and_keeps_the_dc_scan() {
        let out = drop_unused(&tiny()).unwrap();
        assert!(out.contains(&0x55));
        assert!(!out.contains(&0x77));
        assert!(out.ends_with(&[0xff, EOI]));
        // what it wrote is itself a complete progressive JPEG
        assert_eq!(parse(&out).unwrap().scans.len(), 2);
    }

    #[test]
    fn leaves_a_cut_or_incomplete_file_alone() {
        let jpeg = tiny();
        for length in 0..jpeg.len() {
            assert!(drop_unused(&jpeg[..length]).is_none(), "cut at {length}");
        }
        let without_ac = [&jpeg[..26], &[0xff, EOI]].concat();
        assert!(drop_unused(&without_ac).is_none());
        let mut baseline = jpeg;
        baseline[3] = 0xc0;
        assert!(drop_unused(&baseline).is_none());
    }
}
