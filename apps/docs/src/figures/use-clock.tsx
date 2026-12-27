import React from "react";
import { Slider } from "../components/controls.component";

/**
 * A page load the reader can play, or stop anywhere, in milliseconds. It rests at the
 * end, with everything on screen, unless `start` stops it earlier the first time.
 */
export function useClock(end: number, slowdown: number, start = Infinity) {
  // Infinity stays the end when the end moves
  const [time, setTime] = React.useState(start);
  const [playing, setPlaying] = React.useState(false);
  /** The clock while it plays, so that a change of speed carries on from there. */
  const played = React.useRef(0);

  React.useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // a frame can be stamped a few milliseconds before the click that asked for it
      played.current += Math.max(0, now - last) / slowdown;
      last = Math.max(last, now);
      if (played.current < end) {
        setTime(played.current);
        frame = requestAnimationFrame(tick);
      } else {
        setTime(Infinity);
        setPlaying(false);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, slowdown, end]);

  return {
    time: Math.min(time, end),
    end,
    playing,
    play: () => {
      played.current = 0;
      setPlaying(true);
    },
    moveTo: (to: number) => {
      setPlaying(false);
      setTime(to < end ? to : Infinity);
    },
  };
}

/** Goes under what the clock drives. */
export function ClockSlider({ clock }: { clock: ReturnType<typeof useClock> }) {
  return (
    <Slider
      label="Or move the clock yourself"
      value={Math.round(clock.time)}
      min={0}
      max={clock.end}
      onChange={clock.moveTo}
      format={(time) => `${time.toLocaleString("en-US")} ms`}
      className="border-t border-line px-4 pt-3 pb-1 sm:px-5"
    />
  );
}
