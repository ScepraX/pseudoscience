// Courses on a Medium's axes, and what a Lid reads of another's (Formal Structure,
// State variables, Plaats and Distance; the Cosmic Octaaf §2.1).
//
// A Plaats is held as its course, where it stands and how it moves. The Wet
// bends it at its Lid's looks, a host may write it by a Schrift, and the Veld
// keeps each course for as long as a signal from it can still be on its way.
// What reaches one Lid of another left that one a Vertraging before, with the
// course it kept, so it reads where that course has carried it since.

// The course a kept history held at a moment, oldest entry first.
export function courseAt(history, moment) {
  let low = 0;
  let high = history.length - 1;
  if (moment >= history[high].t) return history[high];
  if (moment <= history[0].t) return history[0];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (history[middle].t <= moment) low = middle;
    else high = middle;
  }
  return history[low];
}

// Where a course stands at a moment: its Plaats carried on its koers.
export function plaatsOn(course, moment, axes) {
  const out = {};
  for (const axis of axes) {
    out[axis] = course.plaats[axis] + course.koers[axis] * (moment - course.t);
  }
  return out;
}

function distanceTo(at, course, moment, axes) {
  let square = 0;
  const elapsed = moment - course.t;
  for (let k = 0; k < axes.length; k += 1) {
    const axis = axes[k];
    const d = at[axis] - (course.plaats[axis] + course.koers[axis] * elapsed);
    square += d * d;
  }
  return Math.sqrt(square);
}

// What a reader standing at `at` reads of a history at `moment`: the Plaats
// that left it a Vertraging before, found where the Medium's pace and the
// distance it crossed agree, carried on that course since.
export function readAcross(history, at, moment, pace, axes) {
  let course = history[history.length - 1];
  let delay = distanceTo(at, course, moment, axes) / pace;
  for (let iteration = 0; iteration < 6; iteration += 1) {
    const earlier = courseAt(history, moment - delay);
    const next = distanceTo(at, earlier, moment - delay, axes) / pace;
    const settled = earlier === course && Math.abs(next - delay) <= 1e-12 * Math.max(1, next);
    course = earlier;
    delay = next;
    if (settled) break;
  }
  return { delay, toward: plaatsOn(course, moment, axes) };
}

// A course bent over `elapsed` by a pull (Formal Structure, What the Medium
// adds): what it bends is the course's Beweging, its Energie times how it
// moves over the square of the pace, every course alike for each of its
// Energie. Per unit of Energie that is γ·v, which grows by γ·pull·elapsed;
// how it moves is read back from it, so it never reaches the pace.
export function bendBeweging({ koers, pull, elapsed, pace, axes }) {
  let square = 0;
  for (const axis of axes) square += koers[axis] * koers[axis];
  const gamma = 1 / Math.sqrt(1 - square / (pace * pace));
  const u = {};
  let uSquare = 0;
  for (const axis of axes) {
    u[axis] = gamma * (koers[axis] + pull[axis] * elapsed);
    uSquare += u[axis] * u[axis];
  }
  let back = 1 / Math.sqrt(1 + uSquare / (pace * pace));
  // Where the digits can no longer tell it from the pace, it stays a step
  // short of it, as the Wet keeps every course short of it.
  const speed = Math.sqrt(uSquare) * back;
  const ceiling = pace * (1 - 4 * Number.EPSILON);
  if (speed >= ceiling) back *= ceiling / speed;
  const out = {};
  for (const axis of axes) out[axis] = u[axis] * back;
  return out;
}
