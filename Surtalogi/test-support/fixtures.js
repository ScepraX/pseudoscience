import { Vervorming } from "../src/vervorming.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";

export function makeDeclaration({ crossings = false, spectra = ["Band"] } = {}) {
  const waarden = {
    rho: 0.5,
    gZ: 0.08,
    gz: 0.06,
    kZ: 0.02,
    kz: 0.03,
    zeta: 1,
    alpha: 0.3,
    Tt: 3,
    beta: 0.05,
    kMed: 0.03,
    ageMed: 120,
    S0: 0.42,
    Y0: 2.2,
    yq: 0.01
  };
  const relationValues = (index) => ({
    D: 1 + index * 0.05,
    t0: 0.95 + index * 0.05,
    lam0: 2.8 + index * 0.1,
    I0: 0,
    ups: 0.25 + index * 0.01,
    upsR: 0.03 + index * 0.002,
    lean: 0.35 + index * 0.02,
    gR: 0.5,
    thetaA: 0.15,
    etaA: 0.05,
    thetaPi: 0.01,
    // so low that no gap comes to rest: what these openings are read for is
    // another mechanic, and a gap that stops costs its Relatie Trouw
    thetaLambda: 1e-9
  });
  const lidSpectrum = (index, name) => ({
    eigen: 0.18 + index * 0.035,
    drempel: 0.72,
    leeg: 0.12 + index * 0.02,
    trouw: 0.24 + index * 0.02,
    zelfEigen: 0.08 + index * 0.01,
    zelfEcho: 0.12 + index * 0.01,
    joined: true
  });
  const makeSpectra = (index) =>
    Object.fromEntries(
      spectra.map((name) => [name, lidSpectrum(index, name)])
    );
  const relations = [
    {
      naam: "A",
      kind: "Lid",
      octaaf: "General",
      leden: [],
      plaats: { x: 0, y: 0 },
      waarden: relationValues(0),
      spectra: makeSpectra(0)
    },
    {
      naam: "B",
      kind: "Lid",
      octaaf: "General",
      leden: [],
      plaats: { x: 0.3, y: 0.1 },
      waarden: relationValues(1),
      spectra: makeSpectra(1)
    },
    {
      naam: "C",
      kind: "Lid",
      octaaf: "General",
      leden: [],
      plaats: { x: 0.7, y: 0.25 },
      waarden: relationValues(2),
      spectra: makeSpectra(2)
    }
  ];

  if (crossings) {
    for (const name of spectra) {
      relations[0].spectra[name].eigen = 0.2;
      relations[0].spectra[name].zelfEigen = 0.31;
      relations[0].spectra[name].zelfEcho = 0.31;
      relations[0].spectra[name].leeg = 0.45;
      relations[0].spectra[name].trouw = 0.35;
      relations[0].spectra[name].drempel = 0.7;
    }
  }

  for (const [left, right, suffix] of [
    ["A", "B", 0],
    ["B", "C", 1],
    ["A", "C", 2]
  ]) {
    const name = left + right;
    // Read as one, each of these Duos takes in no one from outside: no share
    // of its Leden passes a θ_π of 1.
    const duoValues = { ...relationValues(3 + suffix), thetaPi: 1 };
    delete duoValues.D;
    relations.push({
      naam: name,
      kind: "Relatie",
      octaaf: "General",
      leden: [left, right],
      waarden: duoValues,
      spectra: Object.fromEntries(
        spectra.map((spectrum) => [
          spectrum,
          {
            drempel: 0.65 + suffix * 0.02,
            leeg: 0.9 + suffix * 0.01,
            trouw: 0.3 + suffix * 0.02,
            zelfEigen: 0.05,
            zelfEcho: 0.08,
            joined: true,
            zijden: {
              [left]: { echo: 0.14 + suffix * 0.01, Z: 0, z: 0 },
              [right]: { echo: 0.16 + suffix * 0.01, Z: 0, z: 0 }
            }
          }
        ])
      )
    });
  }

  return {
    octaven: [
      {
        naam: "General",
        wet: SpeelgoedWet,
        waarden,
        vervorming: { shape: "normal" },
        spectra,
        medium: {
          naam: "General Medium",
          axes: ["x", "y"],
          tauM: 0.7,
          speed: 1.2,
          reach: 0.8,
          warmte: 20
        }
      }
    ],
    relaties: relations
  };
}

// Each misreading at its strength exactly, so that what shakes a look is read.
export function shaken(work) {
  const { normal } = Vervorming.prototype;
  Vervorming.prototype.normal = () => 1;
  try {
    return work();
  } finally {
    Vervorming.prototype.normal = normal;
  }
}
