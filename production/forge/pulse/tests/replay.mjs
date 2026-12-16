// Each input is for the step immediately after the observed snapshot.
// A replacement driver can finish a hold without seeing its initial press.
export function makeDriver(_config) {
  return (snapshot, _tick) => {
    const input = { left: false, right: false, up: false, down: false, action: false };
    const { status, next, holding } = snapshot;
    if (status !== 'playing' || !next) return input;

    const press = next.ticksUntil === 1;
    const sustain = holding && next.end > next.start &&
      next.ticksUntil <= 0 && next.releaseInTicks > 1;
    if (press || sustain) input[next.key] = true;
    return input;
  };
}
