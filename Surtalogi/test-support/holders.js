import { SpeelgoedWet } from "../src/wetten/speelgoed.js";

// A Veld of holders that lives: each the Duo of its body and its Gevoel, met,
// reading and read as one. These are values an Instantie chooses, and no rule:
// a page that shows such a Veld can open from them and set its own.
//
// A body holds itself deep and misreads little, and its Gevoel holds itself
// lightly and misreads much, so what one feels is what moves it. The two rest
// low, and what their holder holds of itself lifts them to about its Drempel:
// there a Realisatie carries it across, and a Schok back.
const Y0 = 2.2;
const S0 = 0.42;
const QUANTUM = 0.001;
const inQuanta = (trouw) => Math.round(trouw / QUANTUM) * QUANTUM;

const LID = { t0: 0.9, lam0: 3.5, I0: 0.32, upsR: 0.03, lean: 0.4, gR: 0.5, thetaA: 0.185, etaA: 0.08, thetaPi: 0.1, thetaLambda: 0.12 };
const HOLDER = { ...LID, ups: 0.08, delta0: 0.5, pi0: 0.6, g: 0.25 };
const WITHIN = { ...LID, D: 0.75, t0: 0.8, thetaA: 0.02, thetaPi: 0.05 };
const BODY = { drempel: 0.33, leeg: -0.21, trouw: 0.5, zelfEigen: 0.5, waarden: { ...WITHIN, lam0: 3, ups: 0.01 } };
const GEVOEL = { drempel: -0.25, leeg: -0.22, trouw: 0.15, zelfEigen: 0.15, waarden: { ...WITHIN, lam0: 6, ups: 0.28 } };

const between = (low, high, share) => low + (high - low) * share;
// Fixed by its place and the number of the Veld: an opening holds no chance.
const share = (k, of, veld) => {
  const v = Math.sin((k + 1) * 12.9898 + of * 78.233 + veld * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

export function veldOfHolders({ holders = 12, veld = 1, gift = 0.008, width = 1.5, height = 1 } = {}) {
  const relaties = Array.from({ length: holders }, (_, k) => {
    const naam = String.fromCharCode(65 + k % 26) + (k < 26 ? "" : Math.floor(k / 26) + 1);
    const [body, gevoel] = [`${naam}·body`, `${naam}·Gevoel`];
    const vol = between(0.1, 0.3, share(k, 1, veld));
    const trouw = inQuanta(Y0 * vol);
    // Each of the two stands where it rests with the other across.
    const rests = ({ leeg, trouw: own }) => leeg + own + trouw;
    const lid = (own, kind, { waarden, ...band }, more) => ({
      naam: own, kind, octaaf: "Veld", leden: [], waarden: { ...waarden }, ...more,
      spectra: { Band: { ...band, eigen: rests(band), zelfEcho: rests(band), joined: true } }
    });
    return [
      lid(body, "Solo", BODY, { plaats: { x: width * share(k, 2, veld), y: height * share(k, 3, veld) } }),
      lid(gevoel, "Gevoel", GEVOEL),
      {
        naam, kind: "Duo", octaaf: "Veld", leden: [body, gevoel], waarden: { ...HOLDER },
        spectra: { Band: {
          drempel: between(0.41, 0.51, share(k, 4, veld)), leeg: S0 * (1 - vol), trouw,
          zelfEigen: 0, zelfEcho: S0 * (1 - vol), joined: false,
          zijden: { [body]: { echo: rests(GEVOEL), Z: 0, z: 0 }, [gevoel]: { echo: rests(BODY), Z: 0, z: 0 } }
        } }
      }
    ];
  }).flat();
  return {
    octaven: [{
      naam: "Veld", wet: SpeelgoedWet, spectra: ["Band"], vervorming: { shape: "normal" },
      waarden: { rho: 0.27, gZ: 0.08, gz: 0.08, kZ: 0.02, kz: 0.03, zeta: 1, alpha: 0.3, Tt: 3.5, beta: 0.05, kMed: 0.19, ageMed: 120, S0, Y0, yq: QUANTUM },
      aandacht: { theta: 3, gain: 0.06 },
      vorming: { y0: 0.6, drempel: 0.21, leeg: 0.025, waarden: { ...LID, ups: 0.325, thetaPi: 0.34 } },
      start: {
        W: 0.2, thetaNew: 0.3, step: 0.05,
        nieuw: { drempel: 0.46, leeg: S0 * 0.57, trouw: inQuanta(Y0 * 0.43), zelfEigen: 0, waarden: { ...HOLDER }, body: BODY, gevoel: GEVOEL }
      },
      god: { gift }, godin: { takeUp: 0.0003 },
      medium: {
        naam: "Medium", axes: ["x", "y"], tauM: 0.7, speed: 1, reach: 0.5, warmte: 1,
        field: { size: 0.5, extent: { x: [0, width], y: [0, height] }, even: 3, capacity: 1, g: 0.6 }
      }
    }],
    relaties
  };
}
