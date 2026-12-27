// Works out the time on the host's phone from how long messages take there and back. The
// quickest round trip lately gives the truest answer. Once a race is on, the clock is only
// ever nudged, because a jump of even a few hundredths of a second shows as a jerk.
const REMEMBER = 16, NUDGE = 0.04, JUMP = 250;

export class HostClock {
  constructor() { this.trips = []; this.offset = 0; this.aim = 0; this.readAt = null; }
  heard(sent, theirs, back) {
    const trip = back - sent;
    if (!Number.isFinite(theirs) || trip < 0) return;
    this.trips.push({ trip, offset: theirs + trip / 2 - back });
    if (this.trips.length > REMEMBER) this.trips.shift();
    this.aim = this.trips.reduce((a, b) => (b.trip < a.trip ? b : a)).offset;
  }
  read(at) {
    const gap = this.aim - this.offset;
    if (this.readAt === null || Math.abs(gap) > JUMP) this.offset = this.aim;
    else { const most = Math.max(0, at - this.readAt) * NUDGE; this.offset += Math.min(most, Math.max(-most, gap)); }
    if (this.trips.length) this.readAt = Math.max(at, this.readAt ?? at);
    return at + this.offset;
  }
}
