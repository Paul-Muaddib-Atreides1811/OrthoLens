/* OrthoLens textbook and AO cross-references.
 * Merged into ORTHOLENS_CARDS at load time (load after cards.js).
 *   ao    AO/OTA (or AO Spine / AO pediatric) correlation. Approximate where stated.
 *   read  [book, where] pointers. Books:
 *           AO  = AO Surgery Reference (surgeryreference.aofoundation.org) / AO Principles of Fracture Management
 *           RG  = Rockwood and Green's Fractures in Adults, 10th ed (chapter numbers)
 *           APL = Apley's System of Orthopaedics and Fractures, 9th ed (printed page numbers)
 *           SAL = Salter, Textbook of Disorders and Injuries of the Musculoskeletal System, 3rd ed (printed page numbers)
 *   bk    what the books add or where they differ (paraphrased, not quoted)
 * Page and chapter numbers refer to these editions only; other editions differ.
 */
var ORTHOLENS_BOOKS = {
  AO: "AO Surgery Reference", RG: "Rockwood & Green 10e", APL: "Apley 9e", SAL: "Salter 3e"
};

var ORTHOLENS_XREF = {
  gustilo: {
    ao: "AO soft-tissue grading for open skin injuries: IO1–IO5, with MT (muscle/tendon) and NV (neurovascular) grades. The OTA Open Fracture Classification (OTA-OFC, 2010) grades skin, muscle, arterial injury, contamination and bone loss.",
    read: [["RG", "Ch 16 Classification and Initial Management of Open Fractures (Gustilo, OTA-OFC, antibiotic table)"], ["APL", "Treatment of open fractures, classifying the injury, p. 706"], ["SAL", "Treatment for open fractures, p. 460"], ["AO", "Soft-tissue injury classification; open fracture management"]],
    bk: "Rockwood: give antibiotics as soon as possible, ideally before arrival or in the ED once the limb is dressed and splinted. Achieve definitive soft-tissue cover within 72 h of injury; repeated serial debridement is best avoided. OTA-OFC: Orthopaedic Trauma Association Open Fracture Study Group, J Orthop Trauma 2010;24(8):457–464 (PMID 20657245)."
  },
  tscherne: {
    ao: "AO equivalent for closed injuries: IC1–IC5 (skin), plus MT and NV grades.",
    read: [["APL", "Tscherne's classification of skin lesions in closed fractures, p. 897"], ["RG", "Ch 16 (soft-tissue classifications)"], ["AO", "Soft-tissue injury classification"]],
    bk: "Apley presents Tscherne in its tibial shaft section, where the soft-tissue grade drives the choice between early fixation and staged treatment."
  },
  aoota: {
    ao: "This card is the AO/OTA system: Fracture and Dislocation Classification Compendium, 2018.",
    read: [["RG", "Ch 5 Classification of Fractures"], ["APL", "Classification of fractures, p. 689"], ["AO", "AO/OTA Fracture and Dislocation Classification (2018)"]],
    bk: "The AO principles are on the separate 'AO principles of fracture management' card."
  },
  compartment: {
    read: [["RG", "Ch 17 Acute Compartment Syndrome"], ["APL", "Compartment syndrome, p. 713 (also p. 295)"], ["SAL", "Compartment syndromes (Volkmann's ischemia), p. 468"]],
    bk: "Rockwood uses the perfusion pressure (diastolic minus compartment pressure) <30 mm Hg as the usual threshold. Children run lower diastolic pressures, so some authors use mean arterial pressure instead."
  },
  splints: {
    read: [["RG", "Ch 10 Principles of Nonoperative Management of Fractures"], ["APL", "Cast splintage and functional bracing, pp. 698–700"], ["SAL", "Specific methods of treatment for closed fractures, p. 446"]]
  },
  schatzker: {
    ao: "AO/OTA 41 (proximal tibia). Approximate crosswalk: I ≈ 41B1 (split) · II ≈ 41B3 (split-depression) · III ≈ 41B2 (pure depression) · IV ≈ medial-plateau 41B · V–VI ≈ 41C. Rockwood treats Schatzker I with 41B1, and V–VI with 41C.",
    read: [["RG", "Ch 62 Tibial Plateau Fractures"], ["APL", "Tibial plateau fractures, p. 890"], ["SAL", "Fractures of the proximal end of the tibia, p. 620"], ["AO", "Proximal tibia (41)"]],
    bk: "Rockwood notes that Schatzker and AO/OTA are both AP-radiograph systems that miss posterior and coronal fracture lines. It recommends CT and the three-column concept, and flags the high-energy varus-hyperextension (HEVBTP) pattern."
  },
  weber: {
    ao: "AO/OTA 44 (malleolar): Weber A ≈ 44A (infrasyndesmotic) · B ≈ 44B (transsyndesmotic) · C ≈ 44C (suprasyndesmotic). AO/OTA expands Weber with groups and subgroups.",
    read: [["RG", "Ch 65 Ankle Fractures"], ["APL", "Malleolar fractures of the ankle, p. 912"], ["SAL", "Fractures and fracture-dislocations of the ankle, p. 611"], ["AO", "Malleoli (44)"]]
  },
  laugehansen: {
    ao: "Approximate: SA → 44A · SER → 44B · PER → 44C · PA → 44B or 44C depending on the fibula level.",
    read: [["RG", "Ch 65 Ankle Fractures"], ["APL", "Malleolar fractures of the ankle, p. 912"], ["SAL", "Fractures and fracture-dislocations of the ankle, p. 611"], ["AO", "Malleoli (44)"]]
  },
  ligament: {
    read: [["APL", "Acute knee ligament injuries, p. 875 · ankle ligament injuries, p. 907"], ["SAL", "Ligamentous sprain, p. 492 · ligamentous injuries of the knee, p. 625 · lateral ligament of the ankle, p. 609"], ["RG", "Ch 61 Knee Dislocations (multiligament injuries)"]]
  },
  outerbridge: {
    read: [["APL", "Patello-femoral pain syndrome (chondromalacia), p. 564 · osteoarthritis, p. 87"], ["SAL", "Reactions of articular cartilage, p. 35"]],
    bk: "None of the three books uses the Outerbridge name; use the primary source."
  },
  rotatorcuff: {
    read: [["APL", "Disorders of the rotator cuff, p. 341"], ["SAL", "Degenerative tendon disease in the shoulder, p. 290 · rupture of the musculotendinous cuff, p. 593"]]
  },
  garden: {
    ao: "AO/OTA 31B (femoral neck). 2018 compendium: B1 subcapital · B2 transcervical · B3 basicervical, with displacement as qualifiers (valgus-impacted, nondisplaced, displaced), so Garden I ≈ valgus-impacted, II ≈ nondisplaced, III–IV ≈ displaced. Rockwood 10e (Fig. 53-6) still shows the older grouping: B1 undisplaced subcapital · B2 transcervical · B3 displaced subcapital.",
    read: [["RG", "Ch 53 Femoral Neck Fractures"], ["APL", "Fractures of the femoral neck, p. 847"], ["SAL", "Fractures of the femoral neck, p. 634"], ["AO", "Proximal femur (31B)"]],
    bk: "Rockwood: surgeons reliably agree only on the main groups (undisplaced, basicervical, displaced); agreement within subdivisions is poor."
  },
  pauwels: {
    ao: "Femoral neck = AO/OTA 31B; Pauwels angle is relevant to transcervical (31B2) fractures.",
    read: [["RG", "Ch 53 Femoral Neck Fractures"], ["APL", "Fractures of the femoral neck, p. 847 · Pauwels' valgus osteotomy, p. 509"], ["AO", "Proximal femur (31B)"]]
  },
  youngburgess: {
    ao: "AO/OTA 61 = Tile: A stable · B rotationally unstable, vertically stable · C rotationally and vertically unstable. Approximate: APC I and LC I ≈ A/stable B · APC II, LC II–III ≈ B · APC III (complete SI disruption) and VS ≈ C.",
    read: [["RG", "Ch 50 Pelvic Ring Injuries (Tile and Young-Burgess tables)"], ["APL", "Fractures of the pelvic ring (APC, LC, VS), p. 833"], ["SAL", "Fractures of the pelvis, p. 642"], ["AO", "Pelvic ring (61)"]],
    bk: "Rockwood: LC is the most common pattern. Young-Burgess is mechanism-based; Tile/AO is stability-based."
  },
  vancouver: {
    ao: "AO/OTA uses the Unified Classification System (UCS; Duncan & Haddad, Bone Joint J 2014;96-B:713, PMID 24891568) for periprosthetic fractures. Vancouver A/B/C carry over; UCS adds D (between two implants), E (two bones supporting one arthroplasty) and F (facing a hemiarthroplasty).",
    read: [["RG", "Ch 59 Lower Extremity Periprosthetic Fractures"], ["APL", "Periprosthetic fractures, p. 865"], ["AO", "Periprosthetic fractures (UCS)"]]
  },
  ficat: {
    read: [["APL", "Osteonecrosis, Ch 6, p. 103 (staging pp. 107–108)"], ["SAL", "Nontraumatic osteonecrosis of the femoral head in adults, p. 357"]],
    bk: "Apley stages hip osteonecrosis with ARCO (stage 0–IV; Table 6.1). It notes that MRI size and location of the necrotic segment (e.g. Shimizu) predict collapse better than Ficat."
  },
  neer: {
    ao: "AO/OTA 11 (2018), approximate: 11A extra-articular unifocal ≈ 2-part · 11B extra-articular bifocal ≈ 3-part · 11C articular/anatomic neck ≈ 4-part, head-split.",
    read: [["RG", "Ch 36 Proximal Humeral Fractures"], ["APL", "Fractures of the proximal humerus, p. 744"], ["SAL", "Fractures of the neck of the humerus, p. 588"], ["AO", "Proximal humerus (11)"]],
    bk: "Rockwood stresses that Neer's 1 cm / 45° thresholds were a pragmatic convention, not derived from outcome data."
  },
  mason: {
    ao: "AO/OTA 2R1 (proximal radius): 2R1A neck (extra-articular) · 2R1B partial articular head ≈ Mason II · 2R1C complete articular head ≈ Mason III.",
    read: [["RG", "Ch 41 Fractures of the Proximal Forearm (Mason and Broberg-Morrey tables)"], ["APL", "Fractured head of radius, p. 752"], ["SAL", "Fractures of the radial head, p. 581"], ["AO", "Proximal radius (2R1)"]],
    bk: "Rockwood gives Mason as I nondisplaced, II displaced partial head, III displaced whole head, IV with elbow dislocation (Johnston). Broberg-Morrey adds the 2 mm and 30% thresholds."
  },
  rockwood: {
    read: [["RG", "Ch 32 Acromioclavicular and Sternoclavicular Joint Injuries (Tossy–Rockwood table)"], ["APL", "Acromioclavicular joint injuries, p. 737"], ["SAL", "Subluxation and dislocation of the AC joint, p. 593"]]
  },
  scaphoid: {
    read: [["RG", "Ch 44 Carpal Fractures and Dislocations"], ["APL", "Fractured scaphoid, p. 780"], ["SAL", "Fractures of the scaphoid, p. 567"], ["AO", "Carpal bones (72)"]]
  },
  flexorzones: {
    read: [["APL", "Open injuries of the hand, tissue repair, p. 797"], ["SAL", "Open tendon injuries, p. 494"], ["RG", "Ch 45 Hand Fractures and Dislocations"]]
  },
  seymour: {
    read: [["APL", "Fractures of the terminal phalanx and mallet finger, pp. 791–793"], ["RG", "Ch 45 Hand Fractures and Dislocations"]]
  },
  asia: {
    read: [["RG", "Ch 47 Principles of Spine Trauma Care"], ["APL", "Neural injuries and Frankel grading, pp. 825–827"], ["SAL", "Spinal paraplegia and quadriplegia, p. 321"]],
    bk: "Apley still presents the older Frankel grades, from which the ASIA scale (AIS A–E) was derived."
  },
  tlics: {
    ao: "AO Spine thoracolumbar system (Vaccaro 2013): morphology A/B/C, neurology N0–N4/NX, modifiers M1/M2. See the 'AO Spine thoracolumbar' card.",
    read: [["RG", "Ch 49 Thoracolumbar Spine Fractures and Dislocations (TLICS and revised AO Spine)"], ["APL", "Thoracolumbar injuries, p. 821"], ["SAL", "Injuries of the thoracic and lumbar spine, p. 602"], ["AO", "AO Spine thoracolumbar classification"]],
    bk: "Rockwood: ≤3 nonoperative, 4 surgeon's choice, ≥5 operative. A reliable neurological exam is often impossible in polytrauma, which limits TLICS."
  },
  slic: {
    ao: "AO Spine subaxial cervical system (Vaccaro, Eur Spine J 2016;25:2173, PMID 25716661): A compression · B tension band · C translation, plus facet (F) injuries, neurology and modifiers.",
    read: [["RG", "Ch 48 Cervical Spine Fractures and Dislocations"], ["APL", "Lower cervical spine injuries, p. 815"], ["SAL", "Injuries of the cervical spine, p. 596"], ["AO", "AO Spine subaxial cervical classification"]],
    bk: "Rockwood words it as 'scores exceeding 5' being operative, while the original SLIC paper (Vaccaro 2007) uses ≥5. Score 4 is indeterminate in both."
  },
  salterharris: {
    ao: "AO pediatric (PCCF; Slongo 2006, PMID 16439900): epiphyseal fractures are coded E. E/1–E/4 correspond to Salter-Harris I–IV.",
    read: [["SAL", "Epiphyseal plate injuries and the Salter-Harris classification, pp. 504–510"], ["APL", "Injuries of the physis, p. 727"], ["AO", "AO Pediatric Comprehensive Classification (PCCF)"]],
    bk: "Salter adds Rang's type VI (perichondrial ring injury, e.g. lawnmower; bad prognosis). About 85% of physeal injuries cause no growth disturbance. Displaced III and IV always need open reduction and internal fixation. Types I–III need about half the immobilization of a metaphyseal fracture. The commonest type IV is the lateral condyle of the humerus. Follow up clinically and radiographically every 6 months for at least 1 year."
  },
  gartland: {
    ao: "AO pediatric (PCCF): supracondylar = 13-M/3, graded by displacement. These grades are not identical to Gartland.",
    read: [["APL", "Supracondylar fractures in children (types I, IIA, IIB, III), p. 758"], ["SAL", "Supracondylar fracture of the humerus, p. 526"], ["AO", "AO Pediatric (PCCF) distal humerus"]],
    bk: "Apley uses I, IIA (angulated), IIB (angulated and malrotated) and III. If the anterior humeral line passes in front of the capitulum, suspect type II."
  },
  delbet: {
    read: [["APL", "Proximal femoral fractures in children, p. 856"], ["SAL", "Fractures of the femoral neck in children, p. 549"], ["AO", "AO Pediatric (PCCF) proximal femur (31)"]],
    bk: "Apley: AVN is the commonest and most feared complication. Between ages 4 and 8 the ligamentum teres adds little blood supply to the epiphysis."
  },
  scfe: {
    read: [["APL", "Slipped capital femoral epiphysis, p. 515"], ["SAL", "Slipped upper femoral epiphysis, p. 361"]],
    bk: "Apley confirms Loder's figures: AVN in 0% of stable and 47% of unstable slips. It also grades slips on the frog lateral (see row). Salter: the opposite hip slips in about 30%; avoid forceful manipulation; follow until the physis closes."
  },
  herring: {
    read: [["APL", "Perthes' disease (Herring and Catterall), p. 511"], ["SAL", "Legg-Perthes' disease, p. 345"]],
    bk: "Salter: the key distinction is less than vs more than half the head involved (Salter–Thompson). Prognosis is good with onset before 5 years. Containment (abduction casts or brace, or varus or innominate osteotomy) suits children over 5 with more than half the head involved."
  },
  bado: {
    read: [["RG", "Ch 42 Diaphyseal Fractures of the Radius and Ulna (Monteggia)"], ["APL", "Monteggia fracture-dislocation, p. 770"], ["SAL", "Proximal third of radius and ulna (children), p. 517"]]
  },
  ponseti: {
    read: [["APL", "Talipes equinovarus (club-foot), p. 591"], ["SAL", "Clubfoot (talipes equinovarus), p. 138"]],
    bk: "Ponseti IV, Smoley EN. Congenital club foot: the results of treatment. J Bone Joint Surg Am. 1963;45:261–275 (cited in Apley)."
  },
  hawkins: {
    ao: "Talus = AO/OTA 81.",
    read: [["RG", "Ch 66 Fractures and Dislocations of the Talus"], ["APL", "Injuries of the talus, p. 921"], ["SAL", "Fractures of the neck of the talus, p. 608"], ["AO", "Talus (81)"]],
    bk: "Rockwood includes Vallier's split of type II into IIA (subtalar subluxation) and IIB (subtalar dislocation)."
  },
  sanders: {
    ao: "Calcaneus = AO/OTA 82.",
    read: [["RG", "Ch 67 Calcaneus Fractures (Sanders table with treatment)"], ["APL", "Fractures of the calcaneum, p. 924"], ["SAL", "Fractures of the os calcis, p. 606"], ["AO", "Calcaneus (82)"]],
    bk: "Rockwood's table links Sanders type to approach: II → percutaneous or sinus tarsi · III → sinus tarsi or extensile · IV → extensile or primary arthrodesis. A 'tongue' IIC can be intra-articular on CT."
  },
  kl: {
    read: [["APL", "Osteoarthritis, Ch 5, p. 87"], ["SAL", "Degenerative joint disease, p. 257"]]
  },
  abxprophy: {
    read: [["RG", "Ch 16 (open-fracture antibiotics) · Ch 29 Osteomyelitis and Other Orthopaedic Infections"], ["APL", "Orthopaedic operations, Ch 12, p. 303"]]
  },
  anticoag: {
    read: [["RG", "Ch 26 Venous Thromboembolism in Patients With Skeletal Trauma"]]
  },
  "nerves-ul": {
    read: [["APL", "Peripheral nerve injuries, Ch 11: radial p. 282 · ulnar p. 283 · median p. 284"], ["SAL", "Acute injuries to specific peripheral nerves, p. 332"], ["RG", "Ch 20 Principles of Nerve Injuries"]]
  },
  "nerves-ll": {
    read: [["APL", "Peripheral nerve injuries, Ch 11: sciatic and femoral p. 285 · peroneal p. 286 · tibial p. 287"], ["SAL", "Acute injuries to specific peripheral nerves, p. 332"], ["RG", "Ch 20 Principles of Nerve Injuries"]]
  },
  myotomes: {
    read: [["APL", "Spine injuries, neurological examination, p. 808"], ["SAL", "Neurological examination, p. 68"]]
  },
  aoprinciples: {
    read: [["AO", "AO Principles of Fracture Management (Buckley, Moran, Apivatthakakul, eds); AO Surgery Reference"], ["RG", "Ch 1 Biomechanics of Fractures and Fracture Fixation · Ch 12 Principles and Biomechanics of Internal Fixation"], ["APL", "How fractures heal (callus vs direct union), p. 689 · internal fixation, p. 700"], ["SAL", "Healing with rigid internal fixation, p. 428"]],
    bk: "Rockwood Ch 1: the classic 2–10% strain window for callus comes from Perren. Newer ovine data suggest a wider envelope: no callus at 0% strain, and optimal callus at roughly 7–24%."
  },
  aospinetl: {
    read: [["RG", "Ch 49 Thoracolumbar Spine Fractures (revised AO Spine classification, Fig. 49-17)"], ["APL", "Thoracolumbar injuries, p. 821"], ["AO", "AO Spine thoracolumbar classification"]],
    bk: "In Kepler 2016 (Eur Spine J 25:1082, PMID 25599849), 100 surgeons new to the system showed moderate overall interobserver agreement (κ 0.56). The A4 subtype was least reliable (κ 0.19)."
  }
};

(function () {
  if (typeof ORTHOLENS_CARDS === "undefined") return;
  ORTHOLENS_CARDS.forEach(function (c) {
    var x = ORTHOLENS_XREF[c.id];
    if (!x) return;
    if (x.ao) c.ao = x.ao;
    if (x.read) c.read = x.read;
    if (x.bk) c.bk = x.bk;
  });
})();
