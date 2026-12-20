/* OrthoLens reference content.
 * Card fields:
 *   id, title, subtitle, category
 *   aliases      terms that always trigger the popup
 *   weakAliases  terms that trigger only when followed (or preceded) by a valid grade, e.g. "garden 3"
 *   rows         [{ k: key, d: description, m: [extra match keys] }]
 *   mgmt, pearl  free text
 *   noun         used by "Copy for notes" ("Schatzker VI tibial plateau fracture (...)"); omit to disable copy
 *   src          primary source(s)
 * General educational reference only. Verify against primary sources and institutional protocols.
 */
var ORTHOLENS_CARDS = [
  /* ---------------- Trauma ---------------- */
  {
    id: "gustilo", title: "Gustilo-Anderson", subtitle: "Open fractures", category: "Trauma",
    aliases: ["gustilo-anderson", "gustilo anderson", "gustilo", "gustillo", "open fracture", "open fractures"],
    noun: "open fracture",
    rows: [
      { k: "I", d: "Wound <1 cm, clean. Minimal soft-tissue injury, simple fracture pattern." },
      { k: "II", d: "Wound 1–10 cm. Moderate soft-tissue injury without extensive flaps or avulsion." },
      { k: "IIIA", d: "Extensive soft-tissue injury or high-energy mechanism, but adequate soft-tissue coverage of bone. Segmental or highly comminuted fractures count as III regardless of wound size." },
      { k: "IIIB", d: "Extensive soft-tissue loss with periosteal stripping and exposed bone. Needs flap coverage." },
      { k: "IIIC", d: "Arterial injury requiring repair, regardless of soft-tissue injury." }
    ],
    mgmt: "Antibiotics as soon as possible (ideally within 1 h of injury), tetanus update, sterile dressing and splint, urgent debridement. Typical regimen: Type I–II → cefazolin; Type III → cefazolin plus gram-negative coverage (e.g. ceftriaxone or gentamicin); add anaerobic coverage (e.g. penicillin) for farm or fecal contamination. Follow your institutional protocol.",
    pearl: "The final grade is assigned in the OR after debridement, not in the ED.",
    src: "Gustilo RB, Anderson JT. J Bone Joint Surg Am. 1976;58(4):453–458 (PMID 773941). Gustilo RB, Mendoza RM, Williams DN. J Trauma. 1984;24(8):742–746 (type III subtypes; PMID 6471139)."
  },
  {
    id: "tscherne", title: "Tscherne", subtitle: "Closed fracture soft-tissue injury", category: "Trauma",
    aliases: ["tscherne"], noun: "closed soft-tissue injury",
    rows: [
      { k: "C0", m: ["0"], d: "Minimal soft-tissue damage; indirect injury, simple fracture." },
      { k: "C1", m: ["1"], d: "Superficial abrasion or contusion from fragment pressure from within." },
      { k: "C2", m: ["2"], d: "Deep contaminated abrasion, local skin or muscle contusion, impending compartment syndrome." },
      { k: "C3", m: ["3"], d: "Extensive skin contusion or crush, degloving, muscle destruction, decompensated compartment syndrome or major vascular injury." }
    ],
    mgmt: "Higher grades favor staged treatment (temporary ex-fix, wait for the soft tissues) before definitive fixation.",
    pearl: "",
    src: "Tscherne H, Oestern HJ. A new classification of soft-tissue damage in open and closed fractures. Unfallheilkunde. 1982;85(3):111–115 (German; PMID 7090085)."
  },
  {
    id: "aoota", title: "AO/OTA naming", subtitle: "Fracture classification code", category: "Trauma",
    aliases: ["ao/ota", "ao ota", "ao classification", "ota classification"],
    rows: [
      { k: "Bone", d: "1 humerus · 2 radius/ulna · 3 femur · 4 tibia/fibula · 5 spine · 6 pelvis · 7 hand · 8 foot · 9 craniomaxillofacial. Also 0 (other) and clavicle/scapula codes (15, 14)." },
      { k: "Segment", d: "1 proximal · 2 diaphysis · 3 distal · 4 malleolar (tibia/fibula only: 44)." },
      { k: "Type (end)", d: "End segments: A extra-articular · B partial articular · C complete articular." },
      { k: "Type (shaft)", d: "Diaphysis: A simple · B wedge · C multifragmentary." },
      { k: "Exceptions", d: "Proximal humerus (11) and proximal femur (31) differ: 31A trochanteric, 31B neck, 31C head. Malleolar 44A/B/C = infra-, trans-, suprasyndesmotic." },
      { k: "Examples", d: "42A = simple tibial shaft fracture · 23C = complete articular distal radius · 33C = complete articular distal femur." }
    ],
    mgmt: "Format: bone + segment, then type, group and subgroup (e.g. 43C3 = pilon, complete articular, multifragmentary). Qualifiers and modifiers follow in brackets or after a dot.",
    pearl: "",
    src: "Meinberg EG, Agel J, Roberts CS, et al. Fracture and Dislocation Classification Compendium—2018. J Orthop Trauma. 2018;32 Suppl 1:S1–S170 (PMID 29256945)."
  },
  {
    id: "aoprinciples", title: "AO principles of fracture management", subtitle: "Reduction, stability, blood supply, mobilization", category: "Trauma",
    aliases: ["ao principles", "absolute stability", "relative stability", "interfragmentary strain", "perren strain", "strain theory"],
    rows: [
      { k: "1. Reduction", d: "Reduce and fix the fracture to restore anatomical relationships: anatomic for joints, length/alignment/rotation for shafts." },
      { k: "2. Stability", d: "Fixation gives absolute or relative stability, as the fracture's 'personality', the patient and the injury require." },
      { k: "3. Blood supply", d: "Preserve the blood supply to soft tissues and bone: gentle reduction techniques and careful handling." },
      { k: "4. Mobilization", d: "Early and safe mobilization and rehabilitation of the injured part and the patient as a whole." },
      { k: "Absolute stability", d: "No motion under load. Healing is direct (primary), without callus. Lag screws plus protection (neutralization) plate, compression plating, tension band. Use for articular fractures and simple diaphyseal patterns (e.g. forearm)." },
      { k: "Relative stability", d: "Controlled motion. Healing is indirect, by callus. IM nail, bridge plate, ex-fix, cast. Use for multifragmentary diaphyseal and metaphyseal fractures." },
      { k: "Strain theory", d: "Strain = gap motion ÷ gap width. Classic teaching (Perren): <2% allows direct healing; 2–10% allows callus; above that, healing fails. Multifragmentary zones spread motion and tolerate more of it; a single small gap under flexible fixation is the worst combination." }
    ],
    mgmt: "Match the construct to the pattern. Simple pattern → anatomic reduction plus absolute stability. Multifragmentary → functional reduction plus relative (bridging) stability. Don't combine a simple fracture gap with flexible fixation: it is a classic path to nonunion and implant failure.",
    pearl: "Callus means relative stability is working. Callus after you intended absolute stability means your construct is moving.",
    src: "Perren SM. Evolution of the internal fixation of long bone fractures. J Bone Joint Surg Br. 2002;84(8):1093–1110 (PMID 12463652). Buckley RE, Moran CG, Apivatthakakul T, eds. AO Principles of Fracture Management. 3rd ed. Thieme; 2017 (book)."
  },
  {
    id: "compartment", title: "Compartment syndrome", subtitle: "Diagnosis and fasciotomy", category: "Trauma",
    aliases: ["compartment syndrome", "fasciotomy", "delta p", "compartment pressure"],
    rows: [
      { k: "Early signs", d: "Pain out of proportion to injury and pain with passive stretch of the compartment's muscles. Pallor, pulselessness and paralysis are late." },
      { k: "ΔP", d: "ΔP = diastolic BP − compartment pressure. ΔP <30 mmHg supports the diagnosis. Remember intra-op diastolic BP is often lower than baseline." },
      { k: "Leg", d: "4 compartments: anterior, lateral, superficial posterior, deep posterior. Typically two-incision fasciotomy." },
      { k: "Forearm", d: "Volar, dorsal and mobile wad. Volar release usually includes carpal tunnel release." },
      { k: "Foot / hand", d: "Foot has up to 9 compartments; hand has 10. Consider in crush injuries and calcaneus fractures." }
    ],
    mgmt: "Clinical diagnosis in an alert patient. Remove circumferential dressings and split casts to skin, keep the limb at heart level. Emergent fasciotomy when diagnosed; leave wounds open and plan a second look.",
    pearl: "Obtunded, intubated or pediatric patients can't report pain: keep a low threshold to measure pressures. In children, rising analgesic requirement (the 3 As: anxiety, agitation, analgesia) is an early sign.",
    src: "McQueen MM, Court-Brown CM. Compartment monitoring in tibial fractures: the pressure threshold for decompression. J Bone Joint Surg Br. 1996;78(1):99–104 (ΔP < 30 mmHg; PMID 8898137)."
  },
  {
    id: "splints", title: "Splinting guide", subtitle: "Which splint for which injury", category: "Trauma",
    aliases: ["splint", "splinting", "sugar tong", "sugar-tong", "thumb spica", "ulnar gutter", "coaptation splint"],
    rows: [
      { k: "Sugar-tong (forearm)", d: "Distal radius and forearm fractures. Wraps around the elbow, so it limits rotation." },
      { k: "Volar wrist", d: "Wrist sprains, soft-tissue injury, carpal tunnel." },
      { k: "Thumb spica", d: "Scaphoid (suspected or confirmed), 1st metacarpal, thumb UCL injuries." },
      { k: "Ulnar gutter", d: "4th/5th metacarpal and phalanx fractures. MCPs flexed 70–90°, IPs extended (intrinsic-plus position)." },
      { k: "Radial gutter", d: "2nd/3rd metacarpal and phalanx fractures, same intrinsic-plus position." },
      { k: "Long-arm posterior", d: "Elbow and proximal forearm injuries; elbow at 90°, forearm neutral." },
      { k: "Coaptation (U-splint)", d: "Humeral shaft fractures, often converted to a functional brace." },
      { k: "Posterior ankle + stirrup", d: "Ankle fractures; ankle at 90° to avoid equinus contracture." },
      { k: "Long-leg posterior", d: "Tibial shaft and knee injuries; knee in slight flexion." },
      { k: "Bulky Jones", d: "Soft-tissue swelling of the ankle or foot; compressive padding plus splints." }
    ],
    mgmt: "Pad bony prominences, don't wrap tightly circumferentially, and recheck neurovascular status after the splint is on. Elevate and give clear return precautions.",
    pearl: "Intrinsic-plus (safe) position prevents MCP extension contractures in the hand.",
    src: "General orthopedic practice (Rockwood and Green's Fractures in Adults; Chapman's Orthopaedic Surgery). Not a single citable source."
  },

  /* ---------------- Lower limb ---------------- */
  {
    id: "schatzker", title: "Schatzker", subtitle: "Tibial plateau fractures", category: "Lower limb",
    aliases: ["schatzker", "shatzker", "schatzer", "tibial plateau"], noun: "tibial plateau fracture",
    rows: [
      { k: "I", d: "Lateral plateau split, usually in younger patients with good bone." },
      { k: "II", d: "Lateral split-depression (most common)." },
      { k: "III", d: "Pure lateral depression, usually in osteoporotic bone." },
      { k: "IV", d: "Medial plateau fracture. High energy and may be a knee-dislocation equivalent: check pulses and ABI." },
      { k: "V", d: "Bicondylar fracture; metaphysis still continuous with the diaphysis." },
      { k: "VI", d: "Metaphyseal–diaphyseal dissociation." }
    ],
    mgmt: "Get a CT for planning. High-energy patterns (IV–VI): watch for compartment syndrome and vascular injury. These are often staged with a spanning ex-fix, then ORIF once the soft tissues allow.",
    pearl: "Lateral plateau fractures often have associated lateral meniscus tears.",
    src: "Schatzker J, McBroom R, Bruce D. The tibial plateau fracture: the Toronto experience 1968–1975. Clin Orthop Relat Res. 1979;(138):94–104 (PMID 445923)."
  },
  {
    id: "weber", title: "Weber (Danis-Weber)", subtitle: "Lateral malleolus / ankle", category: "Lower limb",
    aliases: ["danis-weber", "danis weber", "weber"], weakAliases: ["ankle", "ankle fracture", "lateral malleolus", "fibula fracture"],
    noun: "lateral malleolus fracture",
    rows: [
      { k: "A", d: "Infrasyndesmotic fibula fracture. Syndesmosis intact; usually stable if isolated." },
      { k: "B", d: "Transsyndesmotic (at the level of the joint). Stability depends on the medial side: get a stress or gravity view." },
      { k: "C", d: "Suprasyndesmotic. Syndesmotic injury likely; usually unstable. Examine the proximal fibula (Maisonneuve)." }
    ],
    mgmt: "Assess the medial clear space (widening beyond the superior clear space, roughly >4–5 mm, suggests deltoid injury) and the syndesmosis. Stable isolated A or B fractures: functional treatment in a boot. Unstable: ORIF with or without syndesmotic fixation.",
    pearl: "Always image the whole fibula with an isolated medial malleolus fracture or medial tenderness.",
    src: "Weber BG. Die Verletzungen des oberen Sprunggelenkes. Bern: Huber; 1972. Danis R. Théorie et pratique de l'ostéosynthèse. 1949. (Books: not indexed in PubMed.)"
  },
  {
    id: "laugehansen", title: "Lauge-Hansen", subtitle: "Ankle fracture mechanism", category: "Lower limb",
    aliases: ["lauge-hansen", "lauge hansen", "supination-external rotation", "supination external rotation", "pronation-external rotation", "pronation external rotation", "supination-adduction", "supination adduction", "pronation-abduction", "pronation abduction"],
    weakAliases: ["ser", "per"], noun: "ankle fracture",
    rows: [
      { k: "SA", d: "Supination–adduction: (1) transverse fibula fracture below the joint or LCL injury → (2) vertical medial malleolus fracture. Look for medial plafond impaction." },
      { k: "SER", m: ["SERI", "SERII", "SERIII", "SERIV", "SER1", "SER2", "SER3", "SER4"], d: "Supination–external rotation (most common): (1) AITFL → (2) short oblique fibula fracture at the syndesmosis → (3) PITFL or posterior malleolus → (4) medial malleolus fracture or deltoid rupture. SER IV is unstable." },
      { k: "PA", d: "Pronation–abduction: (1) transverse medial malleolus fracture or deltoid → (2) syndesmotic ligaments → (3) comminuted fibula fracture at or above the syndesmosis." },
      { k: "PER", m: ["PERI", "PERII", "PERIII", "PERIV", "PER1", "PER2", "PER3", "PER4"], d: "Pronation–external rotation: (1) medial malleolus or deltoid → (2) AITFL → (3) high spiral fibula fracture above the syndesmosis → (4) PITFL or posterior malleolus. Syndesmotic injury is common." }
    ],
    mgmt: "The first word is the foot position, the second is the deforming force. Use it to predict the injury sequence and the reduction maneuver (reverse the mechanism).",
    pearl: "",
    src: "Lauge-Hansen N. Fractures of the ankle. II. Combined experimental-surgical and experimental-roentgenologic investigations. Arch Surg. 1950;60(5):957–985 (PMID 15411319)."
  },
  {
    id: "ligament", title: "Ligament sprain grades", subtitle: "ACL / MCL / LCL / PCL / ankle", category: "Sports",
    aliases: ["sprain grade", "ligament grade"], weakAliases: ["mcl", "lcl", "acl", "pcl", "sprain", "lachman"], noun: "ligament sprain", copyName: "Grade",
    rows: [
      { k: "I", m: ["1"], d: "Stretch or microscopic tear. Tender, no increased laxity. MCL: 0–5 mm opening at 30°." },
      { k: "II", m: ["2"], d: "Partial tear. Increased laxity with a firm endpoint. MCL: 5–10 mm opening." },
      { k: "III", m: ["3"], d: "Complete tear. Marked laxity, no firm endpoint. MCL: >10 mm opening." },
      { k: "Lachman", d: "Graded by anterior translation vs the other side: 1+ 3–5 mm, 2+ 6–10 mm, 3+ >10 mm. Note the endpoint (firm vs soft)." }
    ],
    mgmt: "Isolated MCL injuries (even grade III) usually heal in a hinged brace. ACL and PCL tears are graded mostly by laxity; reconstruction depends on activity and instability.",
    pearl: "Valgus laxity in full extension (not just at 30°) suggests cruciate or posterior capsule injury too.",
    src: "Hughston JC, Andrews JR, Cross MJ, Moschi A. Classification of knee ligament instabilities. Part I. J Bone Joint Surg Am. 1976;58(2):159–172 (PMID 1254619). The mm opening and Lachman values are common teaching and aren't in this abstract: verify."
  },
  {
    id: "outerbridge", title: "Outerbridge", subtitle: "Articular cartilage damage", category: "Sports",
    aliases: ["outerbridge", "chondromalacia"], noun: "chondral lesion",
    rows: [
      { k: "0", d: "Normal cartilage." },
      { k: "I", d: "Softening and swelling." },
      { k: "II", d: "Partial-thickness fissuring, area <1.5 cm, not reaching subchondral bone." },
      { k: "III", d: "Fissuring down to subchondral bone, area >1.5 cm." },
      { k: "IV", d: "Exposed subchondral bone." }
    ],
    mgmt: "Many surgeons now use the ICRS grading, which goes by depth rather than size; document lesion size and location separately.",
    pearl: "",
    src: "Outerbridge RE. The etiology of chondromalacia patellae. J Bone Joint Surg Br. 1961;43-B:752–757 (PMID 14038135)."
  },
  {
    id: "rotatorcuff", title: "Rotator cuff tears", subtitle: "Size (DeOrio & Cofield) and fatty infiltration (Goutallier)", category: "Sports",
    aliases: ["rotator cuff tear", "rotator cuff", "goutallier", "cuff tear"],
    rows: [
      { k: "Small", d: "<1 cm." },
      { k: "Medium", d: "1–3 cm." },
      { k: "Large", d: "3–5 cm." },
      { k: "Massive", d: ">5 cm (or ≥2 tendons fully torn, Gerber definition)." },
      { k: "Goutallier 0", d: "Normal muscle." },
      { k: "Goutallier 1", d: "Some fatty streaks." },
      { k: "Goutallier 2", d: "Less fat than muscle." },
      { k: "Goutallier 3", d: "Equal fat and muscle." },
      { k: "Goutallier 4", d: "More fat than muscle." }
    ],
    mgmt: "Goutallier 3–4 and marked retraction predict poor healing after repair; consider alternatives (partial repair, superior capsular reconstruction, tendon transfer, reverse TSA) depending on age and function.",
    pearl: "",
    src: "DeOrio JK, Cofield RH. J Bone Joint Surg Am. 1984;66(4):563–567 (PMID 6707035; a study of revision cuff repair that is commonly cited for the size categories). Goutallier D, et al. Clin Orthop Relat Res. 1994;(304):78–83 (5-stage CT grading; PMID 8020238)."
  },

  /* ---------------- Hip & pelvis ---------------- */
  {
    id: "garden", title: "Garden", subtitle: "Femoral neck fractures", category: "Hip & pelvis",
    aliases: ["femoral neck fracture", "neck of femur fracture"], weakAliases: ["garden"], noun: "femoral neck fracture",
    rows: [
      { k: "I", d: "Incomplete or valgus-impacted." },
      { k: "II", d: "Complete, nondisplaced." },
      { k: "III", d: "Complete, partially displaced (trabeculae malaligned)." },
      { k: "IV", d: "Complete, fully displaced (trabeculae parallel again)." }
    ],
    mgmt: "In practice: nondisplaced (I–II) vs displaced (III–IV). Nondisplaced: fixation in situ (cannulated screws or sliding hip screw). Displaced, young patient: urgent anatomic reduction and fixation. Displaced, older patient: arthroplasty (hemi vs THA based on activity, cognition and pre-existing arthritis).",
    pearl: "Interobserver reliability for all four grades is poor; the displaced vs nondisplaced split is what matters.",
    src: "Garden RS. Low-angle fixation in fractures of the femoral neck. J Bone Joint Surg Br. 1961;43-B:647–663 (not indexed in PubMed; check via the journal)."
  },
  {
    id: "pauwels", title: "Pauwels", subtitle: "Femoral neck fracture angle", category: "Hip & pelvis",
    aliases: ["pauwels"], noun: "femoral neck fracture",
    rows: [
      { k: "I", d: "Fracture line <30° from horizontal. Compression forces dominate." },
      { k: "II", d: "30–50°." },
      { k: "III", d: ">50°. Shear forces dominate, with high risk of nonunion and fixation failure." }
    ],
    mgmt: "Vertical (type III) fractures in young patients: consider a fixed-angle construct (e.g. sliding hip screw with derotation screw, or medial buttress plate) instead of parallel screws alone.",
    pearl: "",
    src: "Pauwels F. Der Schenkelhalsbruch: ein mechanisches Problem. Stuttgart: Enke; 1935 (book; not indexed in PubMed)."
  },
  {
    id: "youngburgess", title: "Young-Burgess", subtitle: "Pelvic ring injuries", category: "Hip & pelvis",
    aliases: ["young-burgess", "young burgess", "pelvic ring"], weakAliases: ["apc", "lc"], noun: "pelvic ring injury",
    rows: [
      { k: "APC I", d: "Symphysis widening <2.5 cm; SI ligaments intact. Stable." },
      { k: "APC II", d: "Symphysis >2.5 cm; anterior SI ligaments torn, posterior intact. Rotationally unstable, vertically stable." },
      { k: "APC III", d: "Complete SI disruption. Rotationally and vertically unstable; highest transfusion needs." },
      { k: "LC I", d: "Sacral buckle fracture on the impact side plus transverse rami fractures." },
      { k: "LC II", d: "LC I plus iliac wing (crescent) fracture." },
      { k: "LC III", d: "LC on the impact side with contralateral APC (\"windswept pelvis\")." },
      { k: "VS", d: "Vertical shear: vertical displacement of the hemipelvis. Unstable." },
      { k: "CM", d: "Combined mechanism." }
    ],
    mgmt: "Hemodynamically unstable patient: ATLS, pelvic binder centered over the greater trochanters, massive transfusion protocol, then angioembolization or preperitoneal packing and ex-fix as per your trauma pathway.",
    pearl: "Binders can hide the injury on later imaging; note on the CT whether the binder was on.",
    src: "Young JW, Burgess AR, Brumback RJ, Poka A. Pelvic fractures: value of plain radiography in early assessment and management. Radiology. 1986;160(2):445–451 (PMID 3726125). Burgess AR, et al. Pelvic ring disruptions: effective classification system and treatment protocols. J Trauma. 1990;30(7):848–856 (PMID 2381002)."
  },
  {
    id: "vancouver", title: "Vancouver", subtitle: "Periprosthetic femur fractures (THA)", category: "Hip & pelvis",
    aliases: ["vancouver", "periprosthetic femur", "periprosthetic fracture"], noun: "periprosthetic femur fracture",
    rows: [
      { k: "AG", d: "Greater trochanter fracture." },
      { k: "AL", d: "Lesser trochanter fracture. Check it isn't a sign of a loose stem or calcar involvement." },
      { k: "B1", d: "Around or just below the stem; stem well fixed → ORIF." },
      { k: "B2", d: "Around the stem; stem loose, good bone stock → revision to a longer stem." },
      { k: "B3", d: "Stem loose, poor bone stock → revision with augmentation or proximal femoral replacement." },
      { k: "C", d: "Well below the stem → ORIF, treated independently of the stem (overlap the stem to avoid a stress riser)." }
    ],
    mgmt: "The key question is B1 vs B2: assume the stem is loose until proven otherwise. Look at history (thigh pain before the fall), radiographs (subsidence, cement mantle fracture, radiolucent lines) and intra-op stability.",
    pearl: "",
    src: "Duncan CP, Masri BA. Fractures of the femur after hip replacement. Instr Course Lect. 1995;44:293–304 (PMID 7797866)."
  },
  {
    id: "ficat", title: "Ficat-Arlet", subtitle: "Femoral head osteonecrosis", category: "Hip & pelvis",
    aliases: ["ficat-arlet", "ficat arlet", "ficat", "avascular necrosis", "osteonecrosis"], noun: "femoral head osteonecrosis",
    rows: [
      { k: "I", d: "Normal radiographs; MRI changes only." },
      { k: "II", d: "Sclerosis and cysts; no collapse." },
      { k: "III", d: "Crescent sign or subchondral collapse; head flattening." },
      { k: "IV", d: "Joint space narrowing, acetabular involvement, degenerative change." }
    ],
    mgmt: "Pre-collapse (I–II): consider core decompression with or without grafting. Post-collapse: arthroplasty in most patients. Image the contralateral hip (often bilateral).",
    pearl: "",
    src: "Ficat RP. Idiopathic bone necrosis of the femoral head: early diagnosis and treatment. J Bone Joint Surg Br. 1985;67(1):3–9 (PMID 3155745)."
  },

  /* ---------------- Upper limb ---------------- */
  {
    id: "neer", title: "Neer", subtitle: "Proximal humerus fractures", category: "Upper limb",
    aliases: ["proximal humerus fracture", "proximal humerus"], weakAliases: ["neer"], noun: "proximal humerus fracture",
    rows: [
      { k: "1-part", m: ["1", "I"], d: "No segment displaced, however many fracture lines. Most fractures; sling and early ROM." },
      { k: "2-part", m: ["2", "II"], d: "One segment displaced (e.g. surgical neck, or greater tuberosity; GT displacement over about 5 mm is often fixed in active patients)." },
      { k: "3-part", m: ["3", "III"], d: "Two segments displaced (e.g. surgical neck plus GT)." },
      { k: "4-part", m: ["4", "IV"], d: "All segments displaced. High AVN risk; arthroplasty (often reverse TSA in older patients) vs ORIF in young patients." },
      { k: "Fx-dislocation / head-split", m: ["HEADSPLIT"], d: "Fracture-dislocation or articular head-splitting pattern." }
    ],
    mgmt: "Four segments: articular head, greater tuberosity, lesser tuberosity, shaft. A segment counts as displaced if displaced >1 cm or angulated >45°.",
    pearl: "Check axillary nerve function (deltoid, lateral shoulder sensation) and get a true axillary view.",
    src: "Neer CS 2nd. Displaced proximal humeral fractures. I. Classification and evaluation. J Bone Joint Surg Am. 1970;52(6):1077–1089 (PMID 5455339)."
  },
  {
    id: "mason", title: "Mason (Johnston modification)", subtitle: "Radial head fractures", category: "Upper limb",
    aliases: ["radial head fracture", "radial head"], weakAliases: ["mason"], noun: "radial head fracture",
    rows: [
      { k: "I", d: "Nondisplaced or minimally displaced (<2 mm)." },
      { k: "II", d: "Displaced >2 mm, partial articular." },
      { k: "III", d: "Comminuted, whole head involved." },
      { k: "IV", d: "Radial head fracture with elbow dislocation." }
    ],
    mgmt: "I: early ROM. II: ORIF if there's a mechanical block to rotation. III: ORIF vs radial head arthroplasty. IV: reduce and address associated injuries (coronoid and LCL in the terrible triad).",
    pearl: "Aspirating the hemarthrosis and injecting local anesthetic helps tell a true block from pain.",
    src: "Mason ML. Br J Surg. 1954;42(172):123–132 (PMID 13209035). Johnston GW. Ulster Med J. 1962;31(1):51–56 (type IV; PMID 14452145)."
  },
  {
    id: "rockwood", title: "Rockwood", subtitle: "AC joint injuries", category: "Upper limb",
    aliases: ["acromioclavicular", "ac joint", "ac separation"], weakAliases: ["rockwood"], noun: "AC joint injury",
    rows: [
      { k: "I", d: "AC ligament sprain. X-ray normal." },
      { k: "II", d: "AC ligaments torn, CC ligaments intact. Mild widening." },
      { k: "III", d: "AC and CC ligaments torn; 25–100% superior displacement." },
      { k: "IV", d: "Clavicle displaced posteriorly through the trapezius (axillary view)." },
      { k: "V", d: "100–300% superior displacement; deltotrapezial fascia stripped." },
      { k: "VI", d: "Inferior displacement (subacromial or subcoracoid). Rare." }
    ],
    mgmt: "I–II: nonoperative. III: controversial; most start nonoperative, with surgery for failures or selected laborers and overhead athletes. IV–VI: usually operative.",
    pearl: "",
    src: "Rockwood CA Jr. Injuries to the acromioclavicular joint. In: Rockwood CA, Green DP, eds. Fractures in Adults. 2nd ed. Lippincott; 1984 (book chapter; not indexed in PubMed)."
  },
  {
    id: "scaphoid", title: "Scaphoid fractures", subtitle: "By location", category: "Hand & wrist",
    aliases: ["scaphoid", "snuffbox"], noun: "scaphoid fracture",
    rows: [
      { k: "Distal pole / tubercle", m: ["DISTAL", "TUBERCLE"], d: "Good blood supply; usually heals with cast immobilization." },
      { k: "Waist", m: ["WAIST"], d: "Most common. Nondisplaced: cast (thumb spica) or percutaneous screw; displaced >1 mm: ORIF." },
      { k: "Proximal pole", m: ["PROXIMAL"], d: "Retrograde blood supply (dorsal branch of the radial artery): high nonunion and AVN risk. Usually fixed." }
    ],
    mgmt: "Snuffbox tenderness with normal x-rays: thumb spica and repeat films at 10–14 days, or early MRI. Displacement signs: >1 mm step, scapholunate angle >60°, lateral intrascaphoid angle >35° (humpback).",
    pearl: "Get a dedicated scaphoid view (ulnar deviation PA).",
    src: "General teaching (Rockwood and Green's Fractures in Adults). Related classification: Herbert TJ, Fisher WE. J Bone Joint Surg Br. 1984;66(1):114–123 (PMID 6693468)."
  },
  {
    id: "flexorzones", title: "Flexor tendon zones", subtitle: "Verdan zones of the hand", category: "Hand & wrist",
    aliases: ["flexor tendon", "no man's land", "verdan"], weakAliases: ["zone"], noun: "flexor tendon injury", copyName: "Zone",
    rows: [
      { k: "I", d: "Distal to the FDS insertion: FDP only (jersey finger territory)." },
      { k: "II", c: "no man's land, A1 pulley to FDS insertion", d: "\"No man's land\": from the A1 pulley to the FDS insertion. FDS and FDP within the sheath." },
      { k: "III", d: "Palm: from the distal carpal tunnel to the A1 pulley (lumbrical origin)." },
      { k: "IV", d: "Within the carpal tunnel." },
      { k: "V", d: "Proximal to the carpal tunnel (forearm)." },
      { k: "Thumb", m: ["T1", "T2", "T3", "TI", "TII", "TIII"], d: "T-I distal to IP joint · T-II A1 pulley to IP joint · T-III thenar eminence." }
    ],
    mgmt: "Repair within ~2 weeks (ideally sooner) with a multistrand core suture plus epitendinous suture, then early protected motion with hand therapy.",
    pearl: "Jersey finger (FDP avulsion, usually ring finger) is graded separately by Leddy-Packer.",
    src: "Kleinert HE, Verdan C. Report of the Committee on Tendon Injuries (IFSSH). J Hand Surg Am. 1983;8(5 Pt 2):794–798 (PMID 6630960)."
  },
  {
    id: "seymour", title: "Seymour fracture", subtitle: "Pediatric distal phalanx physeal fracture with nail bed injury", category: "Hand & wrist",
    aliases: ["seymour"],
    rows: [
      { k: "Pattern", d: "Salter-Harris I/II (or juxta-epiphyseal) distal phalanx fracture with nail bed laceration. Looks like a mallet finger in a child." },
      { k: "Why it matters", d: "It's an open fracture; the germinal matrix is often trapped in the fracture and blocks reduction." },
      { k: "Treatment", d: "Remove the nail plate, irrigate and debride, extract the trapped nail bed, reduce (pin if unstable), repair the nail bed, give antibiotics (e.g. cephalexin)." }
    ],
    mgmt: "A missed Seymour fracture risks osteomyelitis, growth arrest and nail deformity.",
    pearl: "Blood at the nail fold with a flexed DIP in a child = Seymour until proven otherwise.",
    src: "Seymour N. Juxta-epiphysial fracture of the terminal phalanx of the finger. J Bone Joint Surg Br. 1966;48(2):347–349 (PMID 5939484)."
  },

  /* ---------------- Spine ---------------- */
  {
    id: "asia", title: "ASIA Impairment Scale", subtitle: "Spinal cord injury (ISNCSCI)", category: "Spine",
    aliases: ["asia impairment", "asia scale", "isncsci", "spinal cord injury"], weakAliases: ["asia", "ais"], noun: "spinal cord injury",
    rows: [
      { k: "A", d: "Complete: no sensory or motor function preserved in S4–S5." },
      { k: "B", d: "Sensory incomplete: sensory but no motor function below the neurologic level, including S4–S5, and no motor function more than 3 levels below the motor level on either side." },
      { k: "C", d: "Motor incomplete: motor function preserved below the neurologic level, and more than half of key muscles below it are grade <3." },
      { k: "D", d: "Motor incomplete: at least half of key muscles below the neurologic level are grade ≥3." },
      { k: "E", d: "Normal sensory and motor function (in a patient who had prior deficits)." }
    ],
    mgmt: "Use the full ISNCSCI worksheet. Sacral sparing (S4–S5 sensation, deep anal pressure or voluntary anal contraction) is what separates complete from incomplete.",
    pearl: "Don't grade completeness during spinal shock (check the bulbocavernosus reflex).",
    src: "Rupp R, Biering-Sørensen F, Burns SP, et al. International Standards for Neurological Classification of Spinal Cord Injury: Revised 2019. Top Spinal Cord Inj Rehabil. 2021;27(2):1–22 (PMID 34108832)."
  },
  {
    id: "tlics", title: "TLICS", subtitle: "Thoracolumbar injury score (see Calculators)", category: "Spine",
    aliases: ["tlics", "thoracolumbar injury"], noun: "thoracolumbar injury",
    rows: [
      { k: "Morphology", d: "Compression 1 · burst 2 · translation/rotation 3 · distraction 4." },
      { k: "PLC", d: "Intact 0 · suspected/indeterminate 2 · injured 3." },
      { k: "Neuro", d: "Intact 0 · nerve root 2 · complete cord/conus 2 · incomplete cord/conus 3 · cauda equina 3." },
      { k: "Total", d: "≤3 nonoperative · 4 surgeon's choice · ≥5 operative." }
    ],
    mgmt: "Use the TLICS calculator in the Calculators tab.",
    pearl: "",
    src: "Vaccaro AR, Lehman RA Jr, Hurlbert RJ, et al. Spine. 2005;30(20):2325–2333 (PMID 16227897)."
  },
  {
    id: "slic", title: "SLIC", subtitle: "Subaxial cervical injury score (see Calculators)", category: "Spine",
    aliases: ["slic", "subaxial"], noun: "subaxial cervical injury",
    rows: [
      { k: "Morphology", d: "None 0 · compression 1 · burst 2 · distraction 3 · rotation/translation 4." },
      { k: "DLC", d: "Disco-ligamentous complex: intact 0 · indeterminate 1 · disrupted 2." },
      { k: "Neuro", d: "Intact 0 · root 1 · complete cord 2 · incomplete cord 3 · +1 for ongoing cord compression with a deficit." },
      { k: "Total", d: "≤3 nonoperative · 4 surgeon's choice · ≥5 operative." }
    ],
    mgmt: "Use the SLIC calculator in the Calculators tab.",
    pearl: "",
    src: "Vaccaro AR, Hulbert RJ, Patel AA, et al. Spine. 2007;32(21):2365–2374 (PMID 17906580)."
  },

  {
    id: "aospinetl", title: "AO Spine thoracolumbar", subtitle: "Morphology, neurology, modifiers", category: "Spine",
    aliases: ["ao spine", "aospine", "ao spine thoracolumbar", "aospine thoracolumbar"], noun: "thoracolumbar injury", copyName: "AO Spine",
    rows: [
      { k: "A0", d: "Minor, non-structural: transverse or spinous process fracture." },
      { k: "A1", d: "Wedge compression or impaction of a single endplate; posterior wall intact." },
      { k: "A2", d: "Split or pincer fracture involving both endplates; posterior wall intact." },
      { k: "A3", d: "Incomplete burst: one endplate plus the posterior wall." },
      { k: "A4", d: "Complete burst: both endplates plus the posterior wall." },
      { k: "B1", d: "Transosseous tension-band failure of a single vertebra (bony Chance)." },
      { k: "B2", d: "Posterior tension-band disruption (ligamentous or osseous), often with an A-type body fracture." },
      { k: "B3", d: "Hyperextension: anterior tension-band failure, typical in ankylosed spines (AS, DISH)." },
      { k: "C", d: "Displacement or translation in any direction; all elements disrupted." },
      { k: "N", m: ["N0", "N1", "N2", "N3", "N4", "NX"], d: "N0 intact · N1 transient deficit · N2 radiculopathy · N3 incomplete cord or cauda equina · N4 complete cord · NX cannot be examined. '+' marks ongoing compression with a deficit." },
      { k: "M", m: ["M1", "M2"], d: "M1 indeterminate tension-band (PLC) injury · M2 patient-specific comorbidity relevant to treatment (e.g. AS, burns over the site)." }
    ],
    mgmt: "Write it as type plus neurology plus modifier, e.g. 'L1 A3, N0, M1'. Generally: A0–A2 nonoperative. A3/A4 neurologically intact is often nonoperative, but this is debated. B and C injuries are usually operative. Compare with TLICS.",
    pearl: "In ankylosed spines a 'minor' fall can be a B3 or C injury. Image the whole spine.",
    src: "Vaccaro AR, Oner C, Kepler CK, et al. AOSpine thoracolumbar spine injury classification system. Spine. 2013;38(23):2028–2037 (PMID 23970107). Kepler CK, et al. Eur Spine J. 2016;25(4):1082–1086 (reliability; PMID 25599849)."
  },
  /* ---------------- Pediatrics ---------------- */
  {
    id: "salterharris", title: "Salter-Harris", subtitle: "Physeal fractures", category: "Pediatrics",
    aliases: ["salter-harris", "salter harris", "physeal fracture", "growth plate fracture"], weakAliases: ["sh"], noun: "physeal fracture",
    rows: [
      { k: "I", c: "through the physis", d: "Straight across the physis. X-rays often normal; tender over the physis." },
      { k: "II", c: "through the physis and metaphysis", d: "Above: physis plus metaphysis (Thurston-Holland fragment). Most common." },
      { k: "III", c: "through the physis and epiphysis, intra-articular", d: "Lower: physis plus epiphysis. Intra-articular." },
      { k: "IV", c: "through the metaphysis, physis and epiphysis", d: "Through: metaphysis, physis and epiphysis. Intra-articular; growth arrest risk." },
      { k: "V", c: "physeal crush injury", d: "Ruined: crush of the physis. Often diagnosed in retrospect." },
      { k: "VI", c: "perichondrial ring (Rang) injury", d: "Rang's addition: injury to the perichondrial ring (zone of Ranvier), e.g. lawnmower. A peripheral bony bridge often forms; poor growth prognosis." }
    ],
    mgmt: "III–IV usually need anatomic reduction (often ORIF) to restore the joint surface and physis. Counsel families about growth disturbance and arrange follow-up radiographs.",
    pearl: "Mnemonic SALTR: Straight, Above, Lower, Through, Ruined.",
    src: "Salter RB, Harris WR. Injuries involving the epiphyseal plate. J Bone Joint Surg Am. 1963;45(3):587–622 (not indexed in PubMed; check via the journal)."
  },
  {
    id: "gartland", title: "Gartland", subtitle: "Pediatric supracondylar humerus (extension type)", category: "Pediatrics",
    aliases: ["supracondylar humerus", "supracondylar fracture", "supracondylar"], weakAliases: ["gartland"], noun: "supracondylar humerus fracture",
    rows: [
      { k: "I", d: "Nondisplaced. A posterior fat pad sign may be the only clue." },
      { k: "II", d: "Displaced with intact posterior cortex (hinge). IIA: no rotational deformity; IIB: rotation or translation." },
      { k: "III", d: "Completely displaced, no cortical contact." },
      { k: "IV", d: "Multidirectional instability (periosteal hinge lost); usually diagnosed under anesthesia." }
    ],
    mgmt: "I: long-arm cast. IIA: closed treatment possible if the anterior humeral line intersects the capitellum; many get pinned. IIB, III, IV: closed reduction and percutaneous pinning. Document AIN (OK sign), radial and ulnar nerve function and perfusion before and after.",
    pearl: "A pulseless, poorly perfused hand is an emergency. A pink pulseless hand after reduction needs close monitoring and a vascular plan.",
    src: "Gartland JJ. Management of supracondylar fractures of the humerus in children. Surg Gynecol Obstet. 1959;109(2):145–154 (PMID 13675986). Leitch KK, et al. J Bone Joint Surg Am. 2006;88(5):980–985 (type IV; PMID 16651572)."
  },
  {
    id: "delbet", title: "Delbet", subtitle: "Pediatric femoral neck fractures", category: "Pediatrics",
    aliases: ["delbet"], noun: "pediatric femoral neck fracture",
    rows: [
      { k: "I", d: "Transphyseal (with or without epiphyseal dislocation). Highest AVN risk." },
      { k: "II", d: "Transcervical (most common)." },
      { k: "III", d: "Cervicotrochanteric (basicervical)." },
      { k: "IV", d: "Intertrochanteric. Lowest AVN risk." }
    ],
    mgmt: "AVN risk decreases from type I to IV. Displaced fractures usually need urgent reduction and fixation; consider capsular decompression. Avoid crossing the physis if stability allows.",
    pearl: "",
    src: "Colonna PC. Fracture of the neck of the femur in children. Am J Surg. 1929;6:793–797 (describing Delbet's classification; not indexed in PubMed)."
  },
  {
    id: "scfe", title: "SCFE (Loder)", subtitle: "Slipped capital femoral epiphysis", category: "Pediatrics",
    aliases: ["scfe", "slipped capital femoral epiphysis", "slipped upper femoral epiphysis", "sufe", "loder"], noun: "SCFE",
    rows: [
      { k: "Stable", d: "Can bear weight (with or without crutches). AVN risk near 0%." },
      { k: "Unstable", d: "Can't bear weight even with crutches. AVN risk up to ~47% in the original series." },
      { k: "Slip grade", m: ["MILD", "MODERATE", "SEVERE"], d: "Frog lateral, displacement as a fraction of neck width: mild <1/3 · moderate 1/3–1/2 · severe >1/2 (Apley)." },
      { k: "Southwick angle", d: "Slip angle on frog lateral vs the other side: mild <30° · moderate 30–50° · severe >50°." }
    ],
    mgmt: "Non-weight-bearing immediately. In situ fixation with a single cannulated screw (center-center in the epiphysis). Consider prophylactic contralateral pinning in high-risk patients (young age, endocrine disorders).",
    pearl: "Knee pain in an overweight adolescent: examine the hip (loss of internal rotation, obligatory external rotation with flexion). Klein's line on the AP.",
    src: "Loder RT, Richards BS, Shapiro PS, et al. Acute slipped capital femoral epiphysis: the importance of physeal stability. J Bone Joint Surg Am. 1993;75(8):1134–1140 (AVN 47% unstable vs 0% stable; PMID 8354671)."
  },
  {
    id: "herring", title: "Herring lateral pillar", subtitle: "Legg-Calvé-Perthes disease", category: "Pediatrics",
    aliases: ["herring", "lateral pillar", "perthes", "legg-calve-perthes", "legg calve perthes"], noun: "Legg-Calvé-Perthes disease", copyName: "Herring lateral pillar",
    rows: [
      { k: "A", d: "Lateral pillar height fully maintained. Good prognosis." },
      { k: "B", d: ">50% of lateral pillar height maintained. Good outcome when onset is before age 9; less favorable after 9 (1992 series)." },
      { k: "B/C", m: ["BC"], d: "Border group (added 2004): thin or poorly ossified lateral pillar, or loss of exactly 50% of the original pillar height." },
      { k: "C", d: "<50% of lateral pillar height maintained. Most femoral heads end up aspherical, at any age of onset." }
    ],
    mgmt: "Graded at the fragmentation stage. In the 1992 series the pillar group predicted outcome better than age, but age still matters: under ~6 years usually do well with observation and ROM. Older children with B or B/C may benefit from containment surgery.",
    pearl: "",
    src: "Herring JA, Neustadt JB, Williams JJ, et al. J Pediatr Orthop. 1992;12(2):143–150 (PMID 1552014). Herring JA, Kim HT, Browne R. J Bone Joint Surg Am. 2004;86(10):2103–2120 (B/C border group; PMID 15466719)."
  },
  {
    id: "bado", title: "Bado (Monteggia)", subtitle: "Ulna fracture with radial head dislocation", category: "Pediatrics",
    aliases: ["monteggia", "bado"], noun: "Monteggia fracture-dislocation",
    rows: [
      { k: "I", d: "Anterior radial head dislocation; ulna fracture apex anterior. Most common." },
      { k: "II", d: "Posterior or posterolateral dislocation; ulna fracture apex posterior. More common in adults." },
      { k: "III", d: "Lateral or anterolateral dislocation; ulnar metaphyseal fracture. Common in children." },
      { k: "IV", d: "Anterior dislocation with fractures of both the radius and ulna at the same level." }
    ],
    mgmt: "Restore ulnar length and alignment and the radial head usually reduces. Children: often closed reduction (complete fractures may need fixation). Adults: ORIF of the ulna.",
    pearl: "With any forearm fracture, check that the radiocapitellar line points at the capitellum on every view. PIN palsy is the classic nerve injury.",
    src: "Bado JL. The Monteggia lesion. Clin Orthop Relat Res. 1967;50:71–86 (PMID 6029027)."
  },
  {
    id: "ponseti", title: "Ponseti method", subtitle: "Clubfoot (CTEV) casting", category: "Pediatrics",
    aliases: ["ponseti", "clubfoot", "club foot", "talipes", "ctev"],
    rows: [
      { k: "C — Cavus", d: "Corrected first: supinate the forefoot and lift the 1st metatarsal to line it up with the hindfoot." },
      { k: "A + V — Adductus, Varus", d: "Abduct the foot around the talar head (counterpressure on the lateral talar head, not the calcaneocuboid joint); the heel varus corrects with it." },
      { k: "E — Equinus", d: "Corrected last, usually with percutaneous Achilles tenotomy (most children) once abduction is about 60–70°." },
      { k: "Casts", d: "Long-leg casts changed weekly; typically about 5–6 casts before tenotomy, then a final cast for ~3 weeks." },
      { k: "Bracing", d: "Foot abduction brace 23 h/day for ~3 months, then nights and naps until about age 4. Non-adherence is the main cause of relapse." }
    ],
    mgmt: "Track progress with the Pirani score. Don't pronate the foot or press on the calcaneus.",
    pearl: "",
    src: "Ponseti IV. Congenital Clubfoot: Fundamentals of Treatment. Oxford University Press; 1996 (book; not indexed in PubMed)."
  },

  /* ---------------- Foot & ankle ---------------- */
  {
    id: "hawkins", title: "Hawkins", subtitle: "Talar neck fractures", category: "Foot & ankle",
    aliases: ["talar neck", "talus fracture", "talar fracture"], weakAliases: ["hawkins"], noun: "talar neck fracture",
    rows: [
      { k: "I", d: "Nondisplaced. AVN risk low (~0–15%)." },
      { k: "II", d: "Subtalar subluxation or dislocation. AVN risk ~20–50%." },
      { k: "IIA", d: "Vallier: subtalar joint subluxated. No osteonecrosis in Vallier's series (0/21)." },
      { k: "IIB", d: "Vallier: subtalar joint dislocated. Osteonecrosis ~25% in Vallier's series." },
      { k: "III", d: "Subtalar plus tibiotalar dislocation. AVN risk high (often quoted 70–100%)." },
      { k: "IV", d: "III plus talonavicular dislocation. Highest AVN risk." }
    ],
    mgmt: "Urgent reduction of dislocations. Displaced fractures: anatomic ORIF (often dual medial and lateral approaches). Get a CT.",
    pearl: "Hawkins sign: subchondral lucency of the talar dome at 6–8 weeks suggests intact blood supply (a good sign).",
    src: "Hawkins LG. Fractures of the neck of the talus. J Bone Joint Surg Am. 1970;52(5):991–1002 (PMID 5479485). Vallier HA, et al. J Bone Joint Surg Am. 2014;96(3):192–197 (IIA/IIB; osteonecrosis 0% type I/IIA, 25% IIB, 41% III; PMID 24500580). Canale ST, Kelly FB Jr. J Bone Joint Surg Am. 1978;60(2):143–156 (type IV; AVN 2/13 nondisplaced, ~50% with subtalar subluxation, 16/19 with body dislocation; PMID 417084)."
  },
  {
    id: "sanders", title: "Sanders", subtitle: "Intra-articular calcaneus fractures (CT)", category: "Foot & ankle",
    aliases: ["calcaneus fracture", "calcaneal fracture", "calcaneus", "calcaneal"], weakAliases: ["sanders"], noun: "calcaneus fracture",
    rows: [
      { k: "I", d: "Nondisplaced (<2 mm) posterior facet, however many fracture lines. Nonoperative." },
      { k: "II", d: "Two-part posterior facet (A/B/C by fracture line, lateral to medial)." },
      { k: "III", d: "Three-part posterior facet with a centrally depressed fragment." },
      { k: "IV", d: "Four-part or highly comminuted. Worst prognosis; consider primary subtalar arthrodesis." }
    ],
    mgmt: "Classified on the coronal CT cut through the widest part of the posterior facet. Böhler angle normally 20–40°; Gissane angle 120–145°. Smoking, diabetes and PVD raise wound complication risk; wait for the wrinkle sign before an extensile approach.",
    pearl: "Look for lumbar spine fractures with falls from height.",
    src: "Sanders R, Fortin P, DiPasquale T, Walling A. Clin Orthop Relat Res. 1993;(290):87–95 (PMID 8472475)."
  },

  /* ---------------- Adult recon ---------------- */
  {
    id: "kl", title: "Kellgren-Lawrence", subtitle: "Radiographic osteoarthritis", category: "Adult recon",
    aliases: ["kellgren-lawrence", "kellgren lawrence", "kellgren"], weakAliases: ["kl"], noun: "osteoarthritis",
    rows: [
      { k: "0", d: "No radiographic OA." },
      { k: "1", d: "Doubtful joint space narrowing, possible osteophyte." },
      { k: "2", d: "Definite osteophytes, possible joint space narrowing." },
      { k: "3", d: "Multiple osteophytes, definite narrowing, some sclerosis, possible deformity." },
      { k: "4", d: "Large osteophytes, marked narrowing, severe sclerosis, definite deformity." }
    ],
    mgmt: "Use weight-bearing films (e.g. Rosenberg view for the knee). Symptoms don't always match the grade.",
    pearl: "",
    src: "Kellgren JH, Lawrence JS. Radiological assessment of osteo-arthrosis. Ann Rheum Dis. 1957;16(4):494–502 (PMID 13498604)."
  },

  /* ---------------- Peri-op ---------------- */
  {
    id: "abxprophy", title: "Surgical antibiotic prophylaxis", subtitle: "Adult orthopedic surgery", category: "Peri-op",
    aliases: ["antibiotic prophylaxis", "surgical prophylaxis", "cefazolin", "ancef"],
    rows: [
      { k: "Cefazolin", d: "2 g IV (3 g if ≥120 kg) within 60 min before incision. Redose every 4 h, or after blood loss >1500 mL." },
      { k: "Vancomycin", d: "15 mg/kg IV, started 60–120 min before incision. For MRSA colonization or high MRSA risk, usually added to cefazolin." },
      { k: "Clindamycin", d: "900 mg IV within 60 min before incision for severe β-lactam allergy. Redose every 6 h." },
      { k: "Duration", d: "Stop within 24 h after surgery for clean procedures." },
      { k: "Pediatric", d: "Cefazolin 30 mg/kg (max adult dose). See the pediatric dosing calculator." }
    ],
    mgmt: "Most patients with a reported penicillin allergy can safely receive cefazolin; reserve alternatives for true severe reactions. Open fracture antibiotics are a separate regimen (see Gustilo-Anderson).",
    pearl: "",
    src: "Bratzler DW, Dellinger EP, Olsen KM, et al. Clinical practice guidelines for antimicrobial prophylaxis in surgery. Am J Health Syst Pharm. 2013;70(3):195–283 (PMID 23327981). Doses are from the full guideline, not the abstract: verify locally."
  },
  {
    id: "anticoag", title: "Anticoagulant hold times", subtitle: "Before elective surgery / neuraxial anesthesia", category: "Peri-op",
    aliases: ["anticoagulation", "anticoagulant", "hold times", "doac", "apixaban", "rivaroxaban", "warfarin", "clopidogrel", "eliquis", "xarelto", "plavix"],
    rows: [
      { k: "Warfarin", d: "Stop 5 days before; check INR the day before or day of surgery. Bridge only for high thrombotic risk." },
      { k: "Apixaban / rivaroxaban / edoxaban", d: "Low bleeding risk: hold 1 day; high bleeding risk: hold 2 days (normal renal function). ASRA neuraxial: 72 h." },
      { k: "Dabigatran", d: "CrCl ≥50: hold 1–2 days; CrCl 30–50: hold 2–4 days. ASRA neuraxial: 120 h (shorter in some cases)." },
      { k: "Enoxaparin", d: "Prophylactic dose: last dose ≥12 h before. Therapeutic dose: ≥24 h before." },
      { k: "Heparin", d: "SC prophylaxis: 4–6 h (dose-dependent). IV infusion: stop 4–6 h before and check aPTT." },
      { k: "Clopidogrel / ticagrelor", d: "Hold 5 days (ASRA neuraxial: clopidogrel 5–7 days, ticagrelor 5 days)." },
      { k: "Prasugrel", d: "Hold 7 days." },
      { k: "Aspirin", d: "Often continued, especially for secondary prevention. Never stop dual antiplatelet therapy after a recent stent without cardiology input." }
    ],
    mgmt: "These are typical values only. Check renal function, bleeding risk and thrombotic risk, and confirm with anesthesia, pharmacy and current ASRA guidance.",
    pearl: "Hip fractures: don't delay surgery waiting for a full DOAC washout; discuss with anesthesia (general anesthesia avoids the neuraxial timing issue). Reverse warfarin with vitamin K ± PCC per protocol.",
    src: "Horlocker TT, et al. ASRA guidelines, 4th ed. Reg Anesth Pain Med. 2018;43(3):263–309 (PMID 29561531). Douketis JD, et al. PAUSE. JAMA Intern Med. 2019;179(11):1469–1478 (DOAC held 1 day low / 2 days high bleeding risk; PMID 31380891). Douketis JD, et al. CHEST guideline. Chest. 2022;162(5):e207–e243 (PMID 35964704)."
  },

  /* ---------------- Anatomy ---------------- */
  {
    id: "nerves-ul", title: "Upper limb nerves", subtitle: "Motor and sensory quick check", category: "Anatomy",
    aliases: ["axillary nerve", "musculocutaneous", "radial nerve", "posterior interosseous", "median nerve", "anterior interosseous", "ulnar nerve"],
    rows: [
      { k: "Axillary (C5–6)", d: "Deltoid, teres minor. Sensory: lateral shoulder (regimental badge)." },
      { k: "Musculocutaneous (C5–7)", d: "Biceps, brachialis, coracobrachialis. Sensory: lateral forearm (LABCN)." },
      { k: "Radial (C5–T1)", d: "Triceps, brachioradialis, wrist extensors. Sensory: dorsal first web space." },
      { k: "PIN", d: "Finger and thumb MCP extension (wrist extends radially). No sensory loss." },
      { k: "Median (C5–T1)", d: "Forearm flexors, thenar (LOAF: lumbricals 1–2, opponens, APB, FPB). Sensory: palmar radial 3½ digits." },
      { k: "AIN", d: "FPL, FDP index/middle, pronator quadratus. OK sign. No sensory loss." },
      { k: "Ulnar (C8–T1)", d: "FCU, FDP ring/small, intrinsics (crossed fingers, Froment sign). Sensory: ulnar 1½ digits." }
    ],
    mgmt: "Document a full motor and sensory exam before and after any reduction or splinting.",
    pearl: "Holstein-Lewis fracture (distal-third humeral shaft) → radial nerve palsy risk.",
    src: "Standard anatomy texts (e.g. Hoppenfeld, Surgical Exposures in Orthopaedics). General teaching, not a single citable source."
  },
  {
    id: "nerves-ll", title: "Lower limb nerves", subtitle: "Motor and sensory quick check", category: "Anatomy",
    aliases: ["femoral nerve", "obturator nerve", "sciatic nerve", "peroneal nerve", "fibular nerve", "tibial nerve"],
    rows: [
      { k: "Femoral (L2–4)", d: "Quadriceps, iliacus, sartorius. Sensory: anterior thigh; saphenous → medial leg." },
      { k: "Obturator (L2–4)", d: "Hip adductors. Sensory: medial thigh." },
      { k: "Sciatic (L4–S3)", d: "Hamstrings, then divides into tibial and common peroneal." },
      { k: "Tibial", d: "Plantarflexion, toe flexion, inversion (tibialis posterior). Sensory: sole of foot." },
      { k: "Deep peroneal", d: "Ankle dorsiflexion, EHL, EDL. Sensory: first dorsal web space." },
      { k: "Superficial peroneal", d: "Peroneus longus and brevis (eversion). Sensory: dorsum of foot." },
      { k: "Sural", d: "Sensory: lateral foot." }
    ],
    mgmt: "Peroneal nerve palsy: think knee dislocation, fibular neck fracture, tight casts and lateral positioning.",
    pearl: "The peroneal division of the sciatic nerve is more often injured in hip dislocation and THA.",
    src: "Standard anatomy texts (e.g. Hoppenfeld, Surgical Exposures in Orthopaedics). General teaching, not a single citable source."
  },
  {
    id: "myotomes", title: "Myotomes and reflexes", subtitle: "Root-level exam", category: "Anatomy",
    aliases: ["myotome", "myotomes", "dermatome", "dermatomes", "nerve root", "reflexes"],
    rows: [
      { k: "C5", d: "Elbow flexion / shoulder abduction (deltoid, biceps). Reflex: biceps. Sensory: lateral arm." },
      { k: "C6", d: "Wrist extension. Reflex: brachioradialis. Sensory: thumb." },
      { k: "C7", d: "Elbow extension (triceps). Reflex: triceps. Sensory: middle finger." },
      { k: "C8", d: "Finger flexion (FDP middle finger). Sensory: small finger." },
      { k: "T1", d: "Finger abduction (interossei). Sensory: medial arm." },
      { k: "L2", d: "Hip flexion. Sensory: anterior upper thigh." },
      { k: "L3", d: "Knee extension. Sensory: anterior thigh, medial knee." },
      { k: "L4", d: "Ankle dorsiflexion (tibialis anterior). Reflex: patellar. Sensory: medial leg and malleolus." },
      { k: "L5", d: "Great toe extension (EHL). Sensory: dorsum of foot, first web space." },
      { k: "S1", d: "Ankle plantarflexion. Reflex: Achilles. Sensory: lateral foot, sole." }
    ],
    mgmt: "Use the ASIA/ISNCSCI worksheet for formal spinal cord injury documentation. Check rectal tone and perianal sensation when indicated.",
    pearl: "",
    src: "ISNCSCI key muscles and sensory points: Rupp R, et al. Top Spinal Cord Inj Rehabil. 2021;27(2):1–22 (PMID 34108832)."
  }
];
