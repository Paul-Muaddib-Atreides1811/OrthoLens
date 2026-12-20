/* OrthoLens calculators.
 * Field types: { t:"radio", label, opts:[[text, value]] } · { t:"check", label, pts } ·
 *              { t:"num", label, unit, min, max } · { t:"head", label }
 * evaluate(v) gets v.f[i] (radio value, boolean, or number/NaN) and returns
 * { score?, level: "ok"|"warn"|"bad"|"info", lines: [text] }.
 * Calculators without evaluate() sum radio values and checked points, then call interpret(score).
 */
var ORTHOLENS_CALCS = [
  {
    id: "mirels", name: "Mirels score", group: "Oncology",
    desc: "Risk of pathologic fracture through a long-bone metastasis.",
    src: "Mirels H. Clin Orthop Relat Res. 1989;(249):256–264 (PMID 2684463).",
    fields: [
      { t: "radio", label: "Site", opts: [["Upper limb", 1], ["Lower limb", 2], ["Peritrochanteric", 3]] },
      { t: "radio", label: "Pain", opts: [["Mild", 1], ["Moderate", 2], ["Functional (pain with activity)", 3]] },
      { t: "radio", label: "Lesion type", opts: [["Blastic", 1], ["Mixed", 2], ["Lytic", 3]] },
      { t: "radio", label: "Size (fraction of cortex)", opts: [["< 1/3", 1], ["1/3 – 2/3", 2], ["> 2/3", 3]] }
    ],
    interpret: function (s) {
      if (s <= 7) return ["ok", "≤ 7: low risk; Mirels found these can be safely irradiated without prophylactic fixation."];
      if (s === 8) return ["warn", "8: Mirels recommended prophylactic fixation before irradiation for scores ≥ 8. Many now treat 8 as borderline (~15% risk in his data); use clinical judgment."];
      return ["bad", "≥ 9: high risk (~33% or more in Mirels' data). Prophylactic fixation before irradiation."];
    }
  },
  {
    id: "kocher", name: "Kocher criteria (pediatric septic hip)", group: "Infection",
    desc: "Septic arthritis vs transient synovitis of the hip in children.",
    src: "Kocher MS, Zurakowski D, Kasser JR. J Bone Joint Surg Am. 1999;81(12):1662–1670 (PMID 10608376). Caird MS, et al. J Bone Joint Surg Am. 2006;88(6):1251–1257 (PMID 16757758).",
    fields: [
      { t: "check", label: "Non-weight-bearing", pts: 1 }, { t: "check", label: "History of fever (Kocher 1999; later studies used oral temp > 38.5 °C)", pts: 1 },
      { t: "check", label: "ESR ≥ 40 mm/h", pts: 1 }, { t: "check", label: "WBC > 12,000/mm³", pts: 1 }
    ],
    interpret: function (s) {
      var p = ["< 0.2%", "3%", "40%", "93%", "99.6%"][s];
      return [s >= 3 ? "bad" : s === 2 ? "warn" : "ok", "Predicted probability of septic arthritis: " + p + " (Kocher 1999 cohort). Caird 2006 added CRP > 2.0 mg/dL as a strong independent predictor; with all 5 predictors (temp > 38.5 °C, CRP, ESR, non-weight-bearing, WBC) the probability was 98%."];
    }
  },
  {
    id: "lrinec", name: "LRINEC (necrotizing fasciitis)", group: "Infection",
    desc: "Laboratory Risk Indicator for Necrotizing Fasciitis. Original cutoff ≥ 6 (PPV 92%, NPV 96% in the derivation study). Later studies found lower sensitivity: a low score does NOT rule it out.",
    src: "Wong CH, Khin LW, Heng KS, et al. Crit Care Med. 2004;32(7):1535–1541 (PMID 15241098). Risk bands are from the full paper.",
    fields: [
      { t: "radio", label: "CRP (mg/L)", opts: [["< 150", 0], ["≥ 150", 4]] },
      { t: "radio", label: "WBC (×10⁹/L)", opts: [["< 15", 0], ["15 – 25", 1], ["> 25", 2]] },
      { t: "radio", label: "Hemoglobin (g/dL)", opts: [["> 13.5", 0], ["11 – 13.5", 1], ["< 11", 2]] },
      { t: "radio", label: "Sodium (mmol/L)", opts: [["≥ 135", 0], ["< 135", 2]] },
      { t: "radio", label: "Creatinine", opts: [["≤ 1.6 mg/dL (141 µmol/L)", 0], ["> 1.6 mg/dL (141 µmol/L)", 2]] },
      { t: "radio", label: "Glucose", opts: [["≤ 180 mg/dL (10 mmol/L)", 0], ["> 180 mg/dL (10 mmol/L)", 1]] }
    ],
    interpret: function (s) {
      if (s <= 5) return ["ok", "Low risk (< 50%). Clinical suspicion still overrides the score."];
      if (s <= 7) return ["warn", "Intermediate risk (50–75%)."];
      return ["bad", "High risk (> 75%). Urgent surgical exploration if clinically suspected."];
    }
  },
  {
    id: "mess", name: "MESS (Mangled Extremity Severity Score)", group: "Trauma",
    desc: "Ischemia points double if ischemia time > 6 h. Shouldn't be the only basis for an amputation decision.",
    src: "Johansen K, Daines M, Howey T, et al. J Trauma. 1990;30(5):568–572 (MESS ≥ 7 predicted amputation in both cohorts; PMID 2342140).",
    fields: [
      { t: "radio", label: "Skeletal / soft-tissue injury", opts: [["Low energy (stab, simple fracture, low-velocity GSW)", 1], ["Medium energy (open or multiple fractures, dislocation)", 2], ["High energy (close-range shotgun, high-velocity GSW, crush)", 3], ["Very high energy (above + gross contamination, avulsion)", 4]] },
      { t: "radio", label: "Limb ischemia", opts: [["None", 0], ["Pulse reduced or absent, perfusion normal", 1], ["Pulseless, paresthesias, decreased cap refill", 2], ["Cool, paralyzed, insensate, numb", 3]] },
      { t: "radio", label: "Shock", opts: [["SBP always > 90 mmHg", 0], ["Transient hypotension", 1], ["Persistent hypotension", 2]] },
      { t: "radio", label: "Age", opts: [["< 30", 0], ["30 – 50", 1], ["> 50", 2]] },
      { t: "check", label: "Ischemia time > 6 h (doubles ischemia points)", pts: 0 }
    ],
    evaluate: function (v) {
      var s = v.f[0] + v.f[1] * (v.f[4] ? 2 : 1) + v.f[2] + v.f[3];
      return s >= 7
        ? { score: s, level: "bad", lines: ["Score ≥ 7: historically associated with amputation. Use alongside clinical judgment and a multidisciplinary discussion."] }
        : { score: s, level: "ok", lines: ["Score < 7: historically associated with limb salvage."] };
    }
  },
  {
    id: "abi", name: "ABI (ankle-brachial index)", group: "Trauma",
    desc: "After knee dislocation or high-energy lower limb trauma. Use the higher ankle pressure (DP or PT) of the injured limb and the higher brachial pressure.",
    src: "Mills WJ, Barei DP, McNair P. J Trauma. 2004;56(6):1261–1265 (ABI < 0.90: 100% sensitivity and specificity for arterial injury after knee dislocation; PMID 15211135). The > 1.3 cutoff is general vascular teaching.",
    fields: [
      { t: "num", label: "Ankle systolic pressure (injured limb)", unit: "mmHg", min: 0, max: 300 },
      { t: "num", label: "Brachial systolic pressure", unit: "mmHg", min: 1, max: 300 }
    ],
    evaluate: function (v) {
      var a = v.f[0], b = v.f[1];
      if (!(a >= 0) || !(b > 0)) return { level: "info", lines: ["Enter both pressures."] };
      var r = Math.round((a / b) * 100) / 100;
      if (r > 1.3) return { score: r, level: "warn", lines: ["> 1.3: vessels may be noncompressible (e.g. calcified); ABI unreliable. Consider toe pressures or CTA."] };
      if (r >= 0.9) return { score: r, level: "ok", lines: ["≥ 0.9: arterial injury unlikely. Serial exams are still recommended."] };
      return { score: r, level: "bad", lines: ["< 0.9: concerning for arterial injury. Get CT angiography and a vascular surgery consult."] };
    }
  },
  {
    id: "nexus", name: "NEXUS C-spine criteria", group: "Spine",
    desc: "Tick any criterion that is PRESENT. Imaging isn't needed by NEXUS only if all five are absent.",
    src: "Hoffman JR, Mower WR, Wolfson AB, et al. N Engl J Med. 2000;343(2):94–99 (PMID 10891516).",
    fields: [
      { t: "check", label: "Posterior midline cervical tenderness", pts: 1 }, { t: "check", label: "Focal neurologic deficit", pts: 1 },
      { t: "check", label: "Altered level of alertness", pts: 1 }, { t: "check", label: "Evidence of intoxication", pts: 1 },
      { t: "check", label: "Painful distracting injury", pts: 1 }
    ],
    hideScore: true,
    interpret: function (s) {
      return s === 0 ? ["ok", "Low risk: no imaging required by NEXUS."] : ["bad", "Not low risk: cervical spine imaging indicated."];
    }
  },
  {
    id: "ccr", name: "Canadian C-spine rule", group: "Spine",
    desc: "For alert (GCS 15), stable adult trauma patients. Not for patients <16, with known spinal disease, or with acute paralysis.",
    src: "Stiell IG, Wells GA, Vandemheen KL, et al. JAMA. 2001;286(15):1841–1848 (PMID 11597285).",
    fields: [
      { t: "head", label: "1. Any high-risk factor?" },
      { t: "check", label: "Age ≥ 65" },
      { t: "check", label: "Dangerous mechanism (fall ≥ 3 ft / 5 stairs, axial load, high-speed MVC > 100 km/h, rollover, ejection, motorized recreational vehicle, bicycle collision)" },
      { t: "check", label: "Paresthesias in the extremities" },
      { t: "head", label: "2. Any low-risk factor that allows safe ROM testing?" },
      { t: "check", label: "Simple rear-end MVC" },
      { t: "check", label: "Sitting position in the ED" },
      { t: "check", label: "Ambulatory at any time" },
      { t: "check", label: "Delayed onset of neck pain" },
      { t: "check", label: "No midline C-spine tenderness" },
      { t: "head", label: "3. Active rotation" },
      { t: "check", label: "Able to actively rotate neck 45° left and right" }
    ],
    evaluate: function (v) {
      if (v.f[1] || v.f[2] || v.f[3]) return { level: "bad", lines: ["High-risk factor present: imaging indicated."] };
      if (!(v.f[5] || v.f[6] || v.f[7] || v.f[8] || v.f[9])) return { level: "bad", lines: ["No low-risk factor: ROM can't be safely assessed, so imaging is indicated."] };
      if (!v.f[11]) return { level: "bad", lines: ["Unable to rotate 45° each way: imaging indicated."] };
      return { level: "ok", lines: ["No imaging required by the Canadian C-spine rule."] };
    }
  },
  {
    id: "tlics", name: "TLICS (thoracolumbar injury)", group: "Spine",
    desc: "Thoracolumbar Injury Classification and Severity Score.",
    src: "Vaccaro AR, Lehman RA Jr, Hurlbert RJ, et al. Spine. 2005;30(20):2325–2333 (PMID 16227897).",
    fields: [
      { t: "radio", label: "Morphology", opts: [["Compression", 1], ["Burst", 2], ["Translation / rotation", 3], ["Distraction", 4]] },
      { t: "radio", label: "Posterior ligamentous complex", opts: [["Intact", 0], ["Suspected / indeterminate", 2], ["Injured", 3]] },
      { t: "radio", label: "Neurologic status", opts: [["Intact", 0], ["Nerve root", 2], ["Complete cord / conus", 2], ["Incomplete cord / conus", 3], ["Cauda equina", 3]] }
    ],
    interpret: function (s) {
      if (s <= 3) return ["ok", "≤ 3: nonoperative treatment suggested."];
      if (s === 4) return ["warn", "4: surgeon's choice (operative or nonoperative)."];
      return ["bad", "≥ 5: operative treatment suggested."];
    }
  },
  {
    id: "slic", name: "SLIC (subaxial cervical injury)", group: "Spine",
    desc: "Subaxial Cervical Spine Injury Classification.",
    src: "Vaccaro AR, Hulbert RJ, Patel AA, et al. Spine. 2007;32(21):2365–2374 (PMID 17906580).",
    fields: [
      { t: "radio", label: "Morphology", opts: [["No abnormality", 0], ["Compression", 1], ["Burst", 2], ["Distraction (facet perch, hyperextension)", 3], ["Rotation / translation", 4]] },
      { t: "radio", label: "Disco-ligamentous complex", opts: [["Intact", 0], ["Indeterminate", 1], ["Disrupted", 2]] },
      { t: "radio", label: "Neurologic status", opts: [["Intact", 0], ["Root injury", 1], ["Complete cord injury", 2], ["Incomplete cord injury", 3]] },
      { t: "check", label: "Continuous cord compression with neurologic deficit", pts: 1 }
    ],
    interpret: function (s) {
      if (s <= 3) return ["ok", "≤ 3: nonoperative treatment suggested."];
      if (s === 4) return ["warn", "4: surgeon's choice (operative or nonoperative)."];
      return ["bad", "≥ 5: operative treatment suggested."];
    }
  },
  {
    id: "caprini", name: "Caprini VTE risk", group: "Peri-op",
    desc: "2005 Caprini risk assessment model. Most major orthopedic surgery patients score ≥ 5 (arthroplasty and hip/pelvis/leg fractures are 5 points each).",
    src: "Caprini JA. Thrombosis risk assessment as a guide to quality patient care. Dis Mon. 2005;51(2–3):70–78 (PMID 15900257). Item list is from the full paper (no abstract in PubMed).",
    fields: [
      { t: "radio", label: "Age", opts: [["≤ 40", 0], ["41 – 60", 1], ["61 – 74", 2], ["≥ 75", 3]] },
      { t: "head", label: "1 point each" },
      { t: "check", label: "Minor surgery planned", pts: 1 }, { t: "check", label: "BMI > 25", pts: 1 },
      { t: "check", label: "Swollen legs (current)", pts: 1 }, { t: "check", label: "Varicose veins", pts: 1 },
      { t: "check", label: "Pregnant or postpartum", pts: 1 }, { t: "check", label: "History of unexplained or recurrent spontaneous abortion", pts: 1 },
      { t: "check", label: "Oral contraceptives or hormone replacement", pts: 1 }, { t: "check", label: "Sepsis (< 1 month)", pts: 1 },
      { t: "check", label: "Serious lung disease incl. pneumonia (< 1 month)", pts: 1 }, { t: "check", label: "Abnormal pulmonary function", pts: 1 },
      { t: "check", label: "Acute myocardial infarction", pts: 1 }, { t: "check", label: "Congestive heart failure (< 1 month)", pts: 1 },
      { t: "check", label: "History of inflammatory bowel disease", pts: 1 }, { t: "check", label: "Medical patient at bed rest", pts: 1 },
      { t: "head", label: "2 points each" },
      { t: "check", label: "Arthroscopic surgery", pts: 2 }, { t: "check", label: "Major open surgery (> 45 min)", pts: 2 },
      { t: "check", label: "Laparoscopic surgery (> 45 min)", pts: 2 }, { t: "check", label: "Malignancy (present or previous)", pts: 2 },
      { t: "check", label: "Confined to bed (> 72 h)", pts: 2 }, { t: "check", label: "Immobilizing plaster cast", pts: 2 },
      { t: "check", label: "Central venous access", pts: 2 },
      { t: "head", label: "3 points each" },
      { t: "check", label: "History of VTE", pts: 3 }, { t: "check", label: "Family history of VTE", pts: 3 },
      { t: "check", label: "Factor V Leiden", pts: 3 }, { t: "check", label: "Prothrombin 20210A", pts: 3 },
      { t: "check", label: "Lupus anticoagulant", pts: 3 }, { t: "check", label: "Anticardiolipin antibodies", pts: 3 },
      { t: "check", label: "Elevated serum homocysteine", pts: 3 }, { t: "check", label: "Heparin-induced thrombocytopenia", pts: 3 },
      { t: "check", label: "Other congenital or acquired thrombophilia", pts: 3 },
      { t: "head", label: "5 points each" },
      { t: "check", label: "Stroke (< 1 month)", pts: 5 }, { t: "check", label: "Elective major lower extremity arthroplasty", pts: 5 },
      { t: "check", label: "Hip, pelvis or leg fracture", pts: 5 }, { t: "check", label: "Acute spinal cord injury (< 1 month)", pts: 5 }
    ],
    interpret: function (s) {
      if (s === 0) return ["ok", "Very low risk. Early ambulation."];
      if (s <= 2) return ["ok", "Low risk. Mechanical prophylaxis is usually enough."];
      if (s <= 4) return ["warn", "Moderate risk. Consider pharmacologic and/or mechanical prophylaxis."];
      return ["bad", "High risk (≥ 5). Pharmacologic prophylaxis (plus mechanical) unless bleeding risk is high. Follow your service's VTE protocol."];
    }
  },
  {
    id: "beighton", name: "Beighton score (hypermobility)", group: "Sports",
    desc: "One point per side for each of the first four tests, plus one for forward flexion.",
    src: "Beighton P, Solomon L, Soskolne CL. Articular mobility in an African population. Ann Rheum Dis. 1973;32(5):413–418 (PMID 4751776). Malfait F, et al. Am J Med Genet C Semin Med Genet. 2017;175(1):8–26 (age thresholds are in the full text; PMID 28306229).",
    fields: [
      { t: "check", label: "Left 5th MCP passive dorsiflexion > 90°", pts: 1 }, { t: "check", label: "Right 5th MCP passive dorsiflexion > 90°", pts: 1 },
      { t: "check", label: "Left thumb passively to forearm", pts: 1 }, { t: "check", label: "Right thumb passively to forearm", pts: 1 },
      { t: "check", label: "Left elbow hyperextension > 10°", pts: 1 }, { t: "check", label: "Right elbow hyperextension > 10°", pts: 1 },
      { t: "check", label: "Left knee hyperextension > 10°", pts: 1 }, { t: "check", label: "Right knee hyperextension > 10°", pts: 1 },
      { t: "check", label: "Palms flat on the floor with knees straight", pts: 1 }
    ],
    interpret: function (s) {
      return [s >= 5 ? "warn" : "ok", "Generalized joint hypermobility is suggested by ≥ 6 in prepubertal children, ≥ 5 in adults up to 50, and ≥ 4 over 50 (2017 criteria)."];
    }
  },
  {
    id: "pedsdose", name: "Pediatric weight-based dosing", group: "Peri-op",
    desc: "Common orthopedic doses by weight. Check every dose against your institution's formulary and pharmacy, especially for neonates, renal impairment and obesity.",
    src: "Bratzler DW, et al. Am J Health Syst Pharm. 2013;70(3):195–283 (prophylaxis; PMID 23327981). Analgesic doses: standard pediatric formularies, not a single citable source.",
    fields: [{ t: "num", label: "Weight", unit: "kg", min: 1, max: 150 }],
    evaluate: function (v) {
      var w = v.f[0];
      if (!(w > 0)) return { level: "info", lines: ["Enter weight in kg."] };
      function dose(perKg, max) { var d = Math.round(perKg * w); return (max && d > max ? max : d); }
      return {
        level: "info",
        lines: [
          "Cefazolin (surgical prophylaxis): " + dose(30, 2000) + " mg IV (30 mg/kg, max 2 g) within 60 min before incision.",
          "Clindamycin (β-lactam allergy): " + dose(10, 900) + " mg IV (10 mg/kg, max 900 mg).",
          "Vancomycin: " + dose(15) + " mg IV (15 mg/kg), start 60–120 min before incision.",
          "Ceftriaxone: " + dose(50, 2000) + " mg IV (50 mg/kg, max 2 g).",
          "Acetaminophen: " + dose(15, 1000) + " mg PO q6h (15 mg/kg, max 1 g/dose; max 75 mg/kg/day, ≤ 4 g/day). IV dosing differs under 2 years.",
          "Ibuprofen: " + dose(10, 600) + " mg PO q6–8h (10 mg/kg, max 600 mg/dose; max 40 mg/kg/day). Avoid under 6 months."
        ]
      };
    }
  }
];
