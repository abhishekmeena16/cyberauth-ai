/**
 * CyberAuth AI - Feature Engineering & Statistical Aggregator
 * Computes windowed biometric statistics client-side to minimize payload and preserve privacy.
 */

/**
 * Calculates mean and standard deviation of a numeric array.
 * @param {number[]} arr 
 * @returns {{ mean: number, std: number, min: number, max: number }}
 */
export function calculateStats(arr) {
  if (!arr || arr.length === 0) {
    return { mean: 0, std: 0, min: 0, max: 0 };
  }
  const n = arr.length;
  const mean = arr.reduce((acc, val) => acc + val, 0) / n;
  const variance = arr.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / n;
  const std = Math.sqrt(variance);
  const min = Math.min(...arr);
  const max = Math.max(...arr);

  return {
    mean: Math.round(mean * 100) / 100,
    std: Math.round(std * 100) / 100,
    min: Math.round(min * 100) / 100,
    max: Math.round(max * 100) / 100
  };
}

/**
 * Computes mouse trajectory features: velocity, acceleration, straightness ratio (curvature).
 * @param {Array<{x: number, y: number, t: number}>} points 
 * @returns {{ avgVelocity: number, maxVelocity: number, avgAccel: number, straightness: number, jitter: number }}
 */
export function analyzeMouseTrajectory(points) {
  if (!points || points.length < 2) {
    return { avgVelocity: 0, maxVelocity: 0, avgAccel: 0, straightness: 1.0, jitter: 0 };
  }

  let totalDist = 0;
  const velocities = [];
  const accelerations = [];

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const dt = Math.max(1, curr.t - prev.t); // Avoid div by 0
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    totalDist += dist;
    const vel = dist / dt; // pixels per ms
    velocities.push(vel);

    if (velocities.length >= 2) {
      const prevVel = velocities[velocities.length - 2];
      const accel = Math.abs(vel - prevVel) / dt;
      accelerations.push(accel);
    }
  }

  // Straightness: Euclidean displacement / total path length
  const p0 = points[0];
  const pEnd = points[points.length - 1];
  const netDisplacement = Math.sqrt(Math.pow(pEnd.x - p0.x, 2) + Math.pow(pEnd.y - p0.y, 2));
  const straightness = totalDist > 0 ? Math.min(1.0, netDisplacement / totalDist) : 1.0;

  const velStats = calculateStats(velocities);
  const accelStats = calculateStats(accelerations);

  return {
    avgVelocity: Math.round(velStats.mean * 1000) / 1000,
    maxVelocity: Math.round(velStats.max * 1000) / 1000,
    avgAccel: Math.round(accelStats.mean * 10000) / 10000,
    straightness: Math.round(straightness * 1000) / 1000,
    jitter: velStats.std
  };
}
