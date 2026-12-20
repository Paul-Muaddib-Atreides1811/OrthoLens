/* OrthoLens v1.3 expansion: cards drawn from the topics covered in
 * Rockwood & Green 10e (RG), Apley 9e (APL) and Salter 3e (SAL), plus AO.
 * Wording is paraphrased; tables are standard published classifications.
 * Same fields as cards.js, plus ao / read / bk (see books.js). Load after cards.js.
 */
(function () {
  var C = [
  /* ---------------- Upper limb ---------------- */
  {
    id: "clavicle", title: "Clavicle fractures", subtitle: "Allman groups, Neer lateral-third types, Robinson", category: "Upper limb",
    aliases: ["clavicle fracture", "clavicular fracture", "fractured clavicle", "distal clavicle fracture", "lateral clavicle fracture"], noun: "clavicle fracture", copyName: "Allman/Neer",
    rows: [
      { k: "Group I", m: ["I", "1", "MIDSHAFT"], d: "Middle third (~80%). Most heal with a sling. Consider ORIF for shortening >2 cm, 100% displacement with comminution, tented skin, open fractures, floating shoulder, or high-demand patients (lower nonunion, better early function)." },
      { k: "Group II", m: ["II", "2"], d: "Lateral third. Neer subtypes below decide stability." },
      { k: "Group III", m: ["III", "3"], d: "Medial third (rare). Get a CT for posterior displacement; mediastinal structures are at risk." },
      { k: "Neer I", m: ["NEERI"], d: "Lateral to intact CC ligaments. Stable; nonoperative." },
      { k: "Neer II", m: ["NEERII", "IIA", "IIB"], d: "Medial fragment detached from the CC ligaments (IIA: both ligaments on the distal fragment; IIB: conoid torn). Unstable; high nonunion rate, though many nonunions are tolerated." },
      { k: "Neer III", m: ["NEERIII"], d: "Intra-articular into the AC joint, ligaments intact. Stable; risk of later AC arthritis." }
    ],
    mgmt: "Examine skin, neurovascular status and the chest (pneumothorax with high energy). Robinson renumbers: type 1 medial, 2 diaphyseal, 3 lateral. Don't confuse it with Allman/Neer.",
    pearl: "Rockwood: after a displaced lateral-third fracture, only about half of nonunions need further surgery.",
    src: "Allman FL Jr. J Bone Joint Surg Am. 1967;49(4):774–784 (PMID 6026010). Robinson CM. J Bone Joint Surg Br. 1998;80(3):476–484 (PMID 9619941). Neer CS 2nd. Fractures of the distal third of the clavicle. Clin Orthop. 1968;58:43–50.",
    read: [["RG", "Ch 34 Clavicle Fractures"], ["APL", "Fractures of the clavicle, pp. 733–735"], ["SAL", "Fractures of the clavicle, p. 594 (children p. 532)"], ["AO", "Clavicle (15)"]],
    ao: "AO/OTA 15 (clavicle): 15.1 medial · 15.2 shaft · 15.3 lateral end."
  },
  {
    id: "shoulderinstab", title: "Shoulder instability", subtitle: "TUBS / AMBRI and Stanmore", category: "Upper limb",
    aliases: ["shoulder instability", "shoulder dislocation", "glenohumeral instability", "tubs", "ambri", "stanmore classification", "bankart lesion", "hill-sachs"],
    rows: [
      { k: "TUBS", d: "Traumatic, Unidirectional (usually anterior), Bankart lesion, Surgery often needed (recurrence is high in young athletes)." },
      { k: "AMBRI", d: "Atraumatic, Multidirectional, Bilateral, Rehabilitation first, Inferior capsular shift if rehab fails." },
      { k: "Polar I", m: ["1", "I"], d: "Stanmore: traumatic structural (Bankart, often unidirectional)." },
      { k: "Polar II", m: ["2", "II"], d: "Stanmore: atraumatic structural (capsular dysfunction, structural change without trauma)." },
      { k: "Polar III", m: ["3", "III"], d: "Stanmore: muscle patterning, non-structural. Physiotherapy and biofeedback; surgery tends to fail." }
    ],
    mgmt: "After a first anterior dislocation: check axillary nerve function and get a post-reduction axillary view. Look for a greater tuberosity fracture, Hill-Sachs lesion and glenoid bone loss. Age and sport drive the recurrence risk. Patients over ~40 are more likely to have a rotator cuff tear.",
    pearl: "Posterior dislocation is missed on an AP. Think of it after seizures or electrocution: a 'lightbulb' head and no external rotation.",
    src: "Matsen FA III, et al. In: Rockwood CA, Matsen FA, eds. The Shoulder (TUBS/AMBRI). Lewis A, Kitamura T, Bayley JIL. The classification of shoulder instability: new light through old windows. Curr Orthop. 2004;18:97–108 (Stanmore).",
    read: [["RG", "Ch 35 Glenohumeral Instability (Matsen–Thomas, Stanmore, FEDS tables)"], ["APL", "Instability of the shoulder, pp. 353–357 · dislocation of the shoulder, p. 739"], ["SAL", "Dislocations of the shoulder, p. 589"]]
  },
  {
    id: "humeralshaft", title: "Humeral shaft fractures", subtitle: "Acceptable alignment and radial nerve", category: "Upper limb",
    aliases: ["humeral shaft fracture", "humerus shaft fracture", "holstein-lewis", "holstein lewis"],
    rows: [
      { k: "Accept", m: ["ACCEPTABLE"], d: "Functional bracing tolerates up to ~20° anterior angulation, ~30° varus and ~3 cm shortening (Klenerman), which shoulder and elbow motion compensate for." },
      { k: "Brace", d: "Coaptation splint first, then a Sarmiento functional brace at 1–2 weeks. High union rates." },
      { k: "Operate", d: "Open fracture, vascular injury, floating elbow, polytrauma or bilateral injuries, pathological fracture, failed bracing, or a brace the patient can't tolerate." },
      { k: "Holstein-Lewis", m: ["HL"], d: "Spiral fracture of the distal third with lateral spike: the radial nerve can be trapped." },
      { k: "Radial nerve", d: "Palsy in ~10% of closed fractures. Most are neurapraxias: observe, with EMG at ~3–4 months if no recovery. Explore if open, or if palsy appears after manipulation (debated)." }
    ],
    mgmt: "Check and document radial nerve function (wrist and finger extension, first dorsal web sensation) before and after any manipulation.",
    pearl: "",
    src: "Klenerman L. J Bone Joint Surg Br. 1966;48(1):105–111 (PMID 5909054). Holstein A, Lewis GM. J Bone Joint Surg Am. 1963;45:1382–1388 (PMID 14069777).",
    read: [["RG", "Ch 37 Humeral Shaft Fractures"], ["APL", "Fractured shaft of humerus, p. 748"], ["SAL", "Fractures of the shaft of the humerus, p. 584"], ["AO", "Humeral shaft (12)"]],
    ao: "AO/OTA 12: A simple · B wedge · C multifragmentary.",
    bk: "Rockwood's planning table also accepts up to ~3 cm of shortening in the humerus."
  },
  {
    id: "olecranon", title: "Mayo (olecranon)", subtitle: "Olecranon fractures", category: "Upper limb",
    aliases: ["olecranon fracture", "olecranon"], weakAliases: ["mayo"], noun: "olecranon fracture",
    rows: [
      { k: "IA", d: "Nondisplaced, noncomminuted." },
      { k: "IB", d: "Nondisplaced, comminuted." },
      { k: "IIA", d: "Displaced, ulnohumeral joint stable, noncomminuted." },
      { k: "IIB", d: "Displaced, stable, comminuted." },
      { k: "IIIA", d: "Ulnohumeral joint unstable, noncomminuted." },
      { k: "IIIB", d: "Unstable, comminuted." }
    ],
    mgmt: "I: brief splint, early motion (extension intact). IIA: tension-band wiring or plate. IIB: plate. III: plate with restoration of the coronoid and collaterals. In low-demand elderly patients, nonoperative treatment or excision with triceps advancement can work.",
    pearl: "Test active extension against gravity: it shows the extensor mechanism is intact.",
    src: "Cabanela ME, Morrey BF. Fractures of the olecranon. In: Morrey BF, ed. The Elbow and Its Disorders (Mayo classification; book).",
    read: [["RG", "Ch 41 Fractures of the Proximal Forearm (Mayo table)"], ["APL", "Fractures of the olecranon, p. 754"], ["SAL", "Fracture of the olecranon, p. 579"], ["AO", "Proximal ulna (2U1)"]],
    ao: "AO/OTA 2U1 (proximal ulna): olecranon fractures are mostly 2U1B (partial articular)."
  },
  {
    id: "coronoid", title: "Coronoid and terrible triad", subtitle: "Regan-Morrey, O'Driscoll", category: "Upper limb",
    aliases: ["coronoid fracture", "terrible triad", "regan-morrey", "regan morrey", "elbow dislocation"], noun: "coronoid fracture", copyName: "Regan-Morrey",
    rows: [
      { k: "I", d: "Regan-Morrey: tip of the coronoid (a shear fracture from subluxation, not just an avulsion)." },
      { k: "II", d: "≤50% of coronoid height." },
      { k: "III", d: ">50% of coronoid height. A = isolated; B = with elbow dislocation." },
      { k: "O'Driscoll", m: ["ODRISCOLL"], d: "Tip · anteromedial facet (varus posteromedial instability) · basal. Anteromedial facet fractures with LCL injury usually need fixation." },
      { k: "Triad", m: ["TERRIBLETRIAD"], d: "Elbow dislocation + radial head fracture + coronoid fracture." }
    ],
    mgmt: "Terrible triad: fix (or replace) the radial head, fix the coronoid or anterior capsule, repair the LCL, then check stability. Repair the MCL or apply a hinged ex-fix if it is still unstable. Simple dislocations: reduce, check stability, and move early.",
    pearl: "",
    src: "Regan W, Morrey B. J Bone Joint Surg Am. 1989;71(9):1348–1354 (PMID 2793888). O'Driscoll SW, et al. Instr Course Lect. 2003;52:113–134.",
    read: [["RG", "Ch 40 Elbow Dislocations and Terrible Triad Injuries"], ["APL", "Dislocation of the elbow (with associated fractures), pp. 755–757"], ["SAL", "Posterior dislocation of the elbow, p. 582 · fracture-dislocations, p. 584"]]
  },
  {
    id: "forearmdisloc", title: "Forearm fracture-dislocations", subtitle: "Monteggia, Galeazzi, Essex-Lopresti", category: "Upper limb",
    aliases: ["galeazzi", "essex-lopresti", "essex lopresti", "both bone forearm", "both-bone forearm", "forearm fracture"],
    rows: [
      { k: "Monteggia", d: "Ulna fracture + radial head dislocation (see the Bado card)." },
      { k: "Galeazzi", d: "Distal-third radial shaft fracture + DRUJ disruption. In adults: ORIF of the radius, then test the DRUJ. Pin or repair if unstable, and immobilize in the stable position (often supination)." },
      { k: "Essex-Lopresti", d: "Radial head fracture + interosseous membrane tear + DRUJ injury. Wrist pain after a radial head fracture: don't excise the head; preserve or replace it." },
      { k: "Both-bone (adult)", m: ["BOTHBONE"], d: "Adults: ORIF with compression plates (absolute stability) to restore the radial bow and rotation." }
    ],
    mgmt: "Always image the elbow and wrist with any forearm shaft fracture. The forearm is a ring: one break usually means a second injury.",
    pearl: "Galeazzi in a child: usually closed reduction and an above-elbow cast.",
    src: "Galeazzi R. 1934; Essex-Lopresti P. J Bone Joint Surg Br. 1951;33B(2):244–247 (PMID 14832324).",
    read: [["RG", "Ch 42 Diaphyseal Fractures of the Radius and Ulna"], ["APL", "Fractures of the radius and ulna, p. 767 · Galeazzi, p. 771"], ["SAL", "Fractures of the shafts of the radius and ulna, p. 574"], ["AO", "Forearm shaft (2R2/2U2)"]]
  },

  /* ---------------- Hand & wrist ---------------- */
  {
    id: "distalradius", title: "Distal radius fractures", subtitle: "Eponyms, instability and acceptable reduction", category: "Hand & wrist",
    aliases: ["distal radius fracture", "distal radial fracture", "colles", "colles fracture", "smith fracture", "smith's fracture", "barton fracture", "barton's fracture", "chauffeur fracture"],
    rows: [
      { k: "Colles", d: "Extra-articular, dorsally displaced and angulated (dinner-fork deformity)." },
      { k: "Smith", d: "Volarly displaced ('reverse Colles'). Usually unstable; often needs a volar plate." },
      { k: "Barton", d: "Intra-articular rim fracture with carpal subluxation (volar or dorsal). Unstable; buttress plate." },
      { k: "Chauffeur", d: "Radial styloid fracture. Look for scapholunate injury." },
      { k: "Accept", m: ["ACCEPTABLE"], d: "Commonly cited targets: radial shortening <3 mm, dorsal tilt <10° (or within 20° of the other side), articular step or gap <2 mm. Stricter for young, active patients; more lenient over ~65." },
      { k: "Unstable", m: ["LAFONTAINE"], d: "Lafontaine risk factors: dorsal angulation >20°, dorsal comminution, intra-articular extension, associated ulnar fracture, age >60. Three or more predict loss of reduction." }
    ],
    mgmt: "Closed reduction and a well-moulded cast, with radiographs at 1–2 weeks. Fix if reduction is lost or unacceptable. Check median nerve function: acute carpal tunnel syndrome needs urgent release.",
    pearl: "EPL rupture can follow even undisplaced fractures, typically weeks later.",
    src: "Lafontaine M, Hardy D, Delince P. Stability assessment of distal radius fractures. Injury. 1989;20(4):208–210 (PMID 2592094). AAOS Clinical Practice Guideline: Management of Distal Radius Fractures.",
    read: [["RG", "Ch 43 Fractures of the Distal Radius and Ulna"], ["APL", "Fractures of the distal radius in adults, pp. 772–778 (Colles, Smith, Barton)"], ["SAL", "Colles' fracture, p. 570 · Smith's fracture, p. 573"], ["AO", "Distal radius and ulna (2R3)"]],
    ao: "AO/OTA 2R3: A extra-articular · B partial articular (e.g. Barton, styloid) · C complete articular."
  },
  {
    id: "perilunate", title: "Mayfield (perilunate)", subtitle: "Progressive perilunar instability", category: "Hand & wrist",
    aliases: ["perilunate", "perilunate dislocation", "lunate dislocation", "perilunar"], weakAliases: ["mayfield"], noun: "perilunate injury",
    rows: [
      { k: "I", d: "Scapholunate dissociation (or scaphoid fracture: greater-arc variant)." },
      { k: "II", d: "Plus capitolunate disruption: the capitate dislocates (perilunate)." },
      { k: "III", d: "Plus lunotriquetral disruption: the triquetrum separates." },
      { k: "IV", d: "Lunate dislocates volarly (spilled teacup on the lateral) into the carpal tunnel." }
    ],
    mgmt: "Urgent closed reduction, then open repair (ligaments, or fixation of greater-arc fractures). Check and release the median nerve. Commonly missed: look at the lateral, where capitate, lunate and radius should be colinear.",
    pearl: "Greater arc = through bone (e.g. trans-scaphoid perilunate). Lesser arc = purely ligamentous.",
    src: "Mayfield JK, Johnson RP, Kilcoyne RK. J Hand Surg Am. 1980;5(3):226–241 (PMID 7400560).",
    read: [["RG", "Ch 44 Carpal Fractures and Dislocations"], ["APL", "Lunate and perilunate dislocations, p. 784 · scapholunate dissociation, p. 785"], ["SAL", "Dislocation of the lunate, p. 570"]]
  },
  {
    id: "metacarpal", title: "Metacarpal fractures", subtitle: "Boxer's fracture, Bennett, Rolando", category: "Hand & wrist",
    aliases: ["boxer's fracture", "boxers fracture", "boxer fracture", "metacarpal fracture", "bennett fracture", "bennett's fracture", "rolando fracture", "rolando's fracture"],
    rows: [
      { k: "Neck", d: "Boxer's (usually small finger). Commonly tolerated apex-dorsal angulation: index ~10–15°, middle ~15–20°, ring ~30–40°, small ~40–60°. Any malrotation (scissoring) is unacceptable." },
      { k: "Shaft", d: "Less angulation is tolerated than at the neck. Shortening up to a few mm is fine. Fix for malrotation, multiple fractures or open injuries." },
      { k: "Bennett", d: "Two-part intra-articular fracture of the thumb metacarpal base. APL pulls the shaft proximally and radially; the volar-ulnar fragment stays with the AOL. Usually closed reduction and pinning, or ORIF." },
      { k: "Rolando", d: "Comminuted (T/Y) intra-articular thumb base fracture. ORIF if fragments are large; otherwise traction or ex-fix." },
      { k: "Base (ring/small)", m: ["REVERSEBENNETT"], d: "'Reverse Bennett': ECU pulls the small-finger base proximally. Look for CMC subluxation." }
    ],
    mgmt: "Check rotation with the fingers flexed: all should point to the scaphoid. With a 'fight bite' wound over the MCP: irrigate and give antibiotics.",
    pearl: "",
    src: "Bennett EH. 1882; Rolando S. 1910 (eponymous descriptions). Acceptable angulation is consensus teaching; see the book chapters.",
    read: [["RG", "Ch 45 Hand Fractures and Dislocations"], ["APL", "Metacarpal fractures, pp. 787–790 (Bennett, Rolando)"], ["SAL", "Metacarpals, p. 566 · Bennett's fracture, p. 567"]]
  },

  /* ---------------- Spine ---------------- */
  {
    id: "odontoid", title: "Anderson-D'Alonzo", subtitle: "Odontoid (dens) fractures", category: "Spine",
    aliases: ["odontoid fracture", "dens fracture", "anderson-d'alonzo", "anderson d'alonzo", "anderson and d'alonzo"], noun: "odontoid fracture",
    rows: [
      { k: "I", d: "Tip avulsion (alar ligament). Usually stable; rule out occipitocervical dissociation." },
      { k: "II", d: "Through the base of the dens (waist). Highest nonunion risk. Risk factors: displacement >5 mm, posterior displacement, age >50, angulation, delay." },
      { k: "III", d: "Extends into the C2 body (cancellous). Usually heals in a collar or halo." }
    ],
    mgmt: "Type II, young: halo or anterior screw. Type II, elderly: collar (accepting fibrous union) vs C1–C2 fusion. A halo is poorly tolerated in older patients.",
    pearl: "Grauer IIC (fracture line runs anterior-inferior to posterior-superior) or comminuted: anterior screw is unsuitable.",
    src: "Anderson LD, D'Alonzo RT. Fractures of the odontoid process of the axis. J Bone Joint Surg Am. 1974;56(8):1663–1674 (PMID 4434035).",
    read: [["RG", "Ch 48 Cervical Spine Fractures and Dislocations"], ["APL", "Upper cervical spine injuries, p. 813"], ["SAL", "Injuries of the cervical spine, p. 596"]]
  },
  {
    id: "hangman", title: "Levine-Edwards (hangman's)", subtitle: "Traumatic spondylolisthesis of C2", category: "Spine",
    aliases: ["hangman's fracture", "hangmans fracture", "hangman fracture", "traumatic spondylolisthesis of c2", "levine-edwards", "levine edwards", "hangman", "hangmans"], noun: "hangman's fracture",
    rows: [
      { k: "I", d: "<3 mm translation, no angulation. Stable; collar." },
      { k: "II", d: ">3 mm translation with angulation. Traction (gentle extension), then halo." },
      { k: "IIA", d: "Severe angulation with minimal translation (flexion-distraction). NO traction: it worsens the deformity. Gentle extension and compression in a halo." },
      { k: "III", d: "Type I + bilateral C2–C3 facet dislocation. Open reduction and fusion." }
    ],
    mgmt: "Most are type I or II and heal nonoperatively. Spinal canal is wide at C2, so neurological injury is uncommon.",
    pearl: "Recognize IIA before applying traction.",
    src: "Levine AM, Edwards CC. The management of traumatic spondylolisthesis of the axis. J Bone Joint Surg Am. 1985;67(2):217–226 (PMID 3968113).",
    read: [["RG", "Ch 48 Cervical Spine Fractures and Dislocations"], ["APL", "Upper cervical spine injuries, p. 813"], ["SAL", "Injuries of the cervical spine, p. 596"]]
  },

  /* ---------------- Hip & pelvis ---------------- */
  {
    id: "acetabulum", title: "Letournel (acetabulum)", subtitle: "5 elementary + 5 associated patterns", category: "Hip & pelvis",
    aliases: ["acetabular fracture", "acetabulum fracture", "letournel", "judet-letournel", "both column", "both-column"], noun: "acetabular fracture",
    rows: [
      { k: "PW", m: ["POSTERIORWALL"], d: "Elementary: posterior wall (most common). Often with posterior hip dislocation; stability decides treatment." },
      { k: "PC", m: ["POSTERIORCOLUMN"], d: "Elementary: posterior column." },
      { k: "AW", m: ["ANTERIORWALL"], d: "Elementary: anterior wall." },
      { k: "AC", m: ["ANTERIORCOLUMN"], d: "Elementary: anterior column." },
      { k: "T", m: ["TRANSVERSE"], d: "Elementary: transverse (one line through both columns)." },
      { k: "PC+PW", d: "Associated: posterior column + posterior wall." },
      { k: "T+PW", d: "Associated: transverse + posterior wall." },
      { k: "T-type", m: ["TTYPE"], d: "Associated: transverse + vertical split into the obturator foramen." },
      { k: "ACPHT", d: "Associated: anterior column/wall + posterior hemitransverse." },
      { k: "BC", m: ["BOTHCOLUMN", "ABC"], d: "Associated: both column. No articular segment remains attached to the axial skeleton. Spur sign on the obturator oblique." }
    ],
    mgmt: "AP pelvis + Judet views (iliac and obturator oblique) + CT. Fix if roof arc angles are <45°, step/gap >2 mm, posterior wall instability, intra-articular fragments, or the hip is incongruent. Reduce dislocations urgently.",
    pearl: "Six radiographic lines on the AP: iliopectineal, ilioischial, teardrop, roof, anterior wall, posterior wall.",
    src: "Judet R, Judet J, Letournel E. J Bone Joint Surg Am. 1964;46:1615–1646 (PMID 14239854).",
    read: [["RG", "Ch 51 Acetabulum Fractures"], ["APL", "Fractures of the acetabulum, p. 837"], ["SAL", "Traumatic dislocations and fracture-dislocations of the hip, p. 638"], ["AO", "Acetabulum (62)"]],
    ao: "AO/OTA 62: A partial articular, one column/wall · B partial articular, transverse-type · C complete articular (both column)."
  },
  {
    id: "hipdisloc", title: "Hip dislocation and femoral head", subtitle: "Thompson-Epstein and Pipkin", category: "Hip & pelvis",
    aliases: ["hip dislocation", "posterior hip dislocation", "thompson-epstein", "thompson epstein"], noun: "hip dislocation", copyName: "Thompson-Epstein",
    rows: [
      { k: "I", d: "Thompson-Epstein (posterior): with or without minor fracture." },
      { k: "II", d: "With a single large posterior rim fragment." },
      { k: "III", d: "With a comminuted rim, with or without a major fragment." },
      { k: "IV", d: "With a fracture of the acetabular floor." },
      { k: "V", d: "With a femoral head fracture (see the Pipkin card)." }
    ],
    mgmt: "Reduce urgently (ideally within ~6 h to lower the AVN risk). Before reducing, check the sciatic (peroneal division) nerve and look for a femoral neck fracture. Get a post-reduction CT for incarcerated fragments and congruity.",
    pearl: "Posterior dislocation: hip flexed, adducted, internally rotated. Look at the knee and patella (dashboard injury).",
    src: "Thompson VP, Epstein HC. J Bone Joint Surg Am. 1951;33-A(3):746–778 (PMID 14850515). ",
    read: [["RG", "Ch 52 Hip Dislocations and Femoral Head Fractures (Thompson–Epstein table)"], ["APL", "Dislocation of the hip, p. 843"], ["SAL", "Traumatic dislocations of the hip, p. 638 (children p. 551)"]]
  },
  {
    id: "pipkin", title: "Pipkin", subtitle: "Femoral head fractures", category: "Hip & pelvis",
    aliases: ["pipkin", "femoral head fracture"], noun: "femoral head fracture",
    rows: [
      { k: "I", d: "With posterior dislocation; head fracture below (caudad to) the fovea, in the non-weight-bearing part. Small, well-reduced fragments: nonoperative or excision." },
      { k: "II", d: "Fracture above (cephalad to) the fovea, in the weight-bearing part. Anatomic reduction needed: usually ORIF (e.g. via surgical dislocation)." },
      { k: "III", d: "Head fracture + femoral neck fracture. Worst prognosis (AVN): ORIF in the young, arthroplasty in the elderly." },
      { k: "IV", d: "Any of I–III + acetabular fracture. Treatment follows the acetabular fracture." }
    ],
    mgmt: "Reduce the dislocation urgently, then get a CT. Watch for an iatrogenic neck fracture during reduction when the head is fractured.",
    pearl: "",
    src: "Pipkin G. Treatment of grade IV fracture-dislocation of the hip. J Bone Joint Surg Am. 1957;39-A(5):1027–1042 (PMID 13475403).",
    read: [["RG", "Ch 52 Hip Dislocations and Femoral Head Fractures (Pipkin, Brumback tables)"], ["APL", "Dislocation of the hip (with femoral head fracture), p. 843"]],
    ao: "Femoral head = AO/OTA 31C."
  },
  {
    id: "intertroch", title: "Intertrochanteric fractures", subtitle: "Stability, AO 31A and tip-apex distance", category: "Hip & pelvis",
    aliases: ["intertrochanteric fracture", "intertrochanteric", "pertrochanteric fracture", "trochanteric fracture", "tip-apex distance", "tip apex distance"], noun: "intertrochanteric fracture", copyName: "AO/OTA",
    rows: [
      { k: "31A1", m: ["A1"], d: "Simple pertrochanteric, lateral wall intact. Stable: sliding hip screw or nail." },
      { k: "31A2", m: ["A2"], d: "Multifragmentary pertrochanteric, lateral wall incompetent (≤20.5 mm in 2018). Unstable: nail preferred." },
      { k: "31A3", m: ["A3"], d: "Intertrochanteric: reverse obliquity or transverse. Unstable: cephalomedullary nail; a sliding hip screw tends to fail." },
      { k: "TAD", m: ["TIPAPEX"], d: "Tip-apex distance (AP + lateral) ≤25 mm. Larger values sharply raise the cut-out risk (Baumgaertner). Aim center-center or low-center." }
    ],
    mgmt: "Surgery within 24–48 h after medical optimization; the standard of care is operative fixation. Weight-bear as tolerated. Use a geriatric co-management pathway, and treat osteoporosis afterwards.",
    pearl: "Rockwood: a quick check is that the TAD should be about twice the lag screw diameter.",
    src: "Baumgaertner MR, Curtin SL, Lindskog DM, Keggi JM. J Bone Joint Surg Am. 1995;77(7):1058–1064 (PMID 7608228). Meinberg EG, et al. J Orthop Trauma. 2018;32 Suppl 1 (PMID 29256945).",
    read: [["RG", "Ch 54 Trochanteric Hip Fractures"], ["APL", "Intertrochanteric fractures, p. 853"], ["SAL", "Intertrochanteric fractures of the femur, p. 632"], ["AO", "Proximal femur, trochanteric region (31A)"]],
    ao: "AO/OTA 31A (2018): A1 simple pertrochanteric · A2 multifragmentary, lateral wall ≤20.5 mm · A3 intertrochanteric (reverse obliquity)."
  },
  {
    id: "subtroch", title: "Russell-Taylor", subtitle: "Subtrochanteric femur fractures", category: "Hip & pelvis",
    aliases: ["subtrochanteric fracture", "subtrochanteric femur fracture", "russell-taylor", "russell taylor"], noun: "subtrochanteric femur fracture",
    rows: [
      { k: "IA", d: "Piriformis fossa not involved; lesser trochanter intact." },
      { k: "IB", d: "Piriformis fossa not involved; lesser trochanter involved." },
      { k: "IIA", d: "Into the piriformis fossa; stable medial buttress." },
      { k: "IIB", d: "Into the piriformis fossa; unstable medial buttress (lesser trochanter involved)." }
    ],
    mgmt: "Usually a cephalomedullary nail (trochanteric entry handles piriformis extension). Deforming forces: the proximal fragment goes into flexion, abduction and external rotation, so reduce it before nailing (clamps, joysticks, open reduction).",
    pearl: "Varus malreduction is the main cause of nonunion and implant failure.",
    src: "Russell TA, Taylor JC. Subtrochanteric fractures of the femur. In: Browner BD, et al., eds. Skeletal Trauma (book).",
    read: [["RG", "Ch 55 Subtrochanteric Femur Fractures (Russell–Taylor table)"], ["APL", "Subtrochanteric fractures, p. 857"], ["SAL", "Subtrochanteric fractures (children), p. 549"], ["AO", "Proximal femur / femoral shaft (31/32)"]]
  },
  {
    id: "aff", title: "Atypical femur fracture", subtitle: "ASBMR 2014 criteria", category: "Hip & pelvis",
    aliases: ["atypical femur fracture", "atypical femoral fracture", "bisphosphonate fracture", "asbmr criteria"],
    rows: [
      { k: "Location", d: "Anywhere from just below the lesser trochanter to just above the supracondylar flare." },
      { k: "Major", d: "4 of 5 needed: minimal or no trauma · transverse origin at the lateral cortex (may become oblique medially) · complete fractures cross both cortices, possibly with a medial spike (incomplete = lateral cortex only) · non- or minimally comminuted · localized lateral cortical thickening ('beaking')." },
      { k: "Minor", d: "None required: generalized cortical thickening · prodromal thigh pain · bilateral fractures · delayed healing." }
    ],
    mgmt: "Stop the bisphosphonate (or denosumab, with a planned transition) and check calcium and vitamin D. Image the other femur (full length). Complete fracture: IM nail. Incomplete with pain or a 'dreaded black line': prophylactic nailing.",
    pearl: "Avoid varus reduction: these fractures heal slowly.",
    src: "Shane E, et al. Atypical subtrochanteric and diaphyseal femoral fractures: second report of a task force of the ASBMR. J Bone Miner Res. 2014;29(1):1–23 (PMID 23712442).",
    read: [["RG", "Ch 56 Atypical Femur Fractures (ASBMR criteria table)"]]
  },
  {
    id: "femshaft", title: "Winquist-Hansen", subtitle: "Femoral shaft comminution", category: "Lower limb",
    aliases: ["femoral shaft fracture", "femur shaft fracture", "femur fracture", "winquist", "winquist-hansen"], noun: "femoral shaft fracture",
    rows: [
      { k: "0", d: "No comminution." },
      { k: "I", d: "Small butterfly (<25%); ≥75% cortical contact." },
      { k: "II", d: "Butterfly 25–50%; ≥50% cortical contact." },
      { k: "III", d: "Large butterfly 50–75%; minimal cortical contact." },
      { k: "IV", d: "Circumferential comminution; no cortical contact (segmental comminution)." }
    ],
    mgmt: "IM nail (antegrade or retrograde) within 24 h in stable patients; damage-control ex-fix if physiologically unstable. Get a fine-cut CT of the femoral neck: ipsilateral neck fractures are often missed. Watch for fat embolism.",
    pearl: "Statically lock all nails; comminution grade originally decided locking.",
    src: "Winquist RA, Hansen ST Jr, Clawson DK. Closed intramedullary nailing of femoral fractures. J Bone Joint Surg Am. 1984;66(4):529–539 (PMID 6707031).",
    read: [["RG", "Ch 57 Femoral Shaft Fractures (Winquist–Hansen table)"], ["APL", "Femoral shaft fractures, p. 859"], ["SAL", "Fractures of the femoral shaft, p. 630 (children p. 545)"], ["AO", "Femoral shaft (32)"]],
    ao: "AO/OTA 32: A simple · B wedge · C multifragmentary (roughly: Winquist 0 ≈ A, I–III ≈ B, IV ≈ C)."
  },

  /* ---------------- Lower limb ---------------- */
  {
    id: "kneedisloc", title: "Schenck (knee dislocation)", subtitle: "Anatomic KD classification", category: "Lower limb",
    aliases: ["knee dislocation", "schenck", "multiligament knee", "multi-ligament knee"], weakAliases: ["kd"], noun: "knee dislocation",
    rows: [
      { k: "KD I", m: ["I", "KDI"], d: "Single cruciate (usually PCL intact) with variable collateral injury." },
      { k: "KD II", m: ["II", "KDII"], d: "Both cruciates torn, both collaterals intact (uncommon)." },
      { k: "KD III", m: ["III", "KDIII", "IIIM", "IIIL"], d: "Both cruciates + one collateral (M or L). KD IIIL has more peroneal nerve injury." },
      { k: "KD IV", m: ["IV", "KDIV"], d: "Both cruciates + both collaterals." },
      { k: "KD V", m: ["V", "KDV"], d: "Dislocation with periarticular fracture." },
      { k: "C / N", m: ["C", "N"], d: "Suffix C = arterial injury, N = nerve injury (e.g. KD IIIL-CN)." }
    ],
    mgmt: "Reduce urgently and recheck pulses. ABI ≥0.9 with normal pulses: serial exams. ABI <0.9 or abnormal pulses: CT angiography or vascular surgery. Hard signs: straight to the OR. Many dislocations have reduced spontaneously: treat a multiligament injury as a dislocation.",
    pearl: "Popliteal artery repair after ~8 h of ischemia has a high amputation rate. Do fasciotomy with revascularization.",
    src: "Wascher DC. High-velocity knee dislocation with vascular injury. Clin Sports Med. 2000;19(3):457–477 (PMID 10918960). Schenck RC Jr. The dislocated knee. Instr Course Lect. 1994;43:127–136.",
    read: [["RG", "Ch 61 Knee Dislocations (modified Schenck table)"], ["APL", "Dislocation of knee, p. 884"], ["SAL", "Traumatic dislocation of the knee, p. 627"]]
  },
  {
    id: "patella", title: "Patella fractures", subtitle: "Patterns and operative criteria", category: "Lower limb",
    aliases: ["patella fracture", "patellar fracture", "fractured patella"],
    rows: [
      { k: "Nondisplaced", d: "Extensor mechanism intact (straight-leg raise possible) and displacement within criteria: cylinder or brace in extension, weight-bearing as tolerated." },
      { k: "ORIF criteria", m: ["ORIF"], d: "Articular step-off >2 mm or fragment separation >3 mm, or loss of active extension." },
      { k: "Transverse", d: "Tension-band (K-wires or cannulated screws + wire), or plates." },
      { k: "Comminuted / pole", m: ["INFERIORPOLE", "COMMINUTED"], d: "Fix if possible (plates, basket). Partial patellectomy with tendon reattachment for unreconstructable inferior pole fragments." },
      { k: "Sleeve", d: "Children: cartilage sleeve avulsion from the inferior pole. X-ray shows only a small fleck, so it's easily missed. ORIF." }
    ],
    mgmt: "Open fractures and skin abrasions are common: assess carefully. Bipartite patella (superolateral, smooth margins, often bilateral) mimics a fracture.",
    pearl: "",
    src: "Rockwood & Green 10e Ch 60; operative criteria are consensus teaching.",
    read: [["RG", "Ch 60 Patellar Fractures and Dislocations and Extensor Mechanism Injuries"], ["APL", "Fractured patella, p. 887 · dislocation of patella, p. 888"], ["SAL", "Fractures of the patella, p. 628"], ["AO", "Patella (34)"]],
    ao: "AO/OTA 34: A extra-articular · B partial articular (vertical) · C complete articular (transverse, comminuted)."
  },
  {
    id: "tibialshaft", title: "Tibial shaft fractures", subtitle: "Acceptable alignment for closed treatment", category: "Lower limb",
    aliases: ["tibial shaft fracture", "tibia shaft fracture", "tibia fracture", "tibial fracture"],
    rows: [
      { k: "Varus/valgus", m: ["CORONAL"], d: "<5°." },
      { k: "Sagittal", d: "Apex anterior or posterior <5–10°." },
      { k: "Rotation", d: "<10° (0–10°)." },
      { k: "Shortening", d: "<10–12 mm (Rockwood's authors prefer 5–10 mm: what a shoe lift can compensate)." },
      { k: "Closed Rx", m: ["SARMIENTO"], d: "Long-leg cast, then functional brace (Sarmiento) for low-energy, stable, minimally shortened fractures." }
    ],
    mgmt: "Most adult displaced fractures get a reamed IM nail. Proximal-third fractures tend to go into valgus and procurvatum: use blocking screws or a semi-extended nailing position. Monitor for compartment syndrome.",
    pearl: "An intact fibula pushes an isolated tibial fracture into varus.",
    src: "Rockwood & Green 10e Table 63-3 (based largely on Sarmiento's functional bracing criteria).",
    read: [["RG", "Ch 63 Tibia and Fibula Shaft Fractures (Table 63-3)"], ["APL", "Fractures of tibia and fibula, pp. 897–905"], ["SAL", "Fractures of the shafts of the tibia and fibula, p. 616"], ["AO", "Tibial shaft (42)"]],
    ao: "AO/OTA 42: A simple · B wedge · C multifragmentary."
  },
  {
    id: "pilon", title: "Rüedi-Allgöwer (pilon)", subtitle: "Distal tibial plafond fractures", category: "Lower limb",
    aliases: ["pilon fracture", "pilon", "plafond fracture", "tibial plafond", "ruedi-allgower", "ruedi allgower", "rüedi-allgöwer"], noun: "pilon fracture",
    rows: [
      { k: "I", d: "Cleavage fracture without significant articular displacement." },
      { k: "II", d: "Significant articular displacement, minimal comminution." },
      { k: "III", d: "Articular impaction and comminution." },
      { k: "Staged", m: ["SPANSCANPLAN"], d: "High energy: span (ankle-spanning ex-fix ± fibular fixation) → scan (CT in the frame) → plan, then definitive ORIF once the soft tissues allow (wrinkle sign, often 1–3 weeks)." }
    ],
    mgmt: "Restore length, alignment and rotation; restore the articular surface; bone graft metaphyseal defects; buttress the metaphysis. Posttraumatic arthritis is common even with good reductions.",
    pearl: "Staged protocols (Sirkin, Patterson) cut wound complications compared with early ORIF.",
    src: "Rüedi TP, Allgöwer M. Fractures of the lower end of the tibia into the ankle joint. Injury. 1969;1:92–99. Sirkin M, et al. J Orthop Trauma. 1999;13(2):78–84 (staged protocol; PMID 10052780).",
    read: [["RG", "Ch 64 Tibial Pilon Fractures"], ["APL", "Pilon fractures, p. 916"], ["AO", "Distal tibia (43)"]],
    ao: "AO/OTA 43: A extra-articular · B partial articular · C complete articular (C1 simple articular/simple metaphyseal · C2 simple articular/multifragmentary metaphyseal · C3 multifragmentary articular)."
  },

  /* ---------------- Foot & ankle ---------------- */
  {
    id: "lisfranc", title: "Lisfranc injuries", subtitle: "Myerson / Hardcastle (tarsometatarsal)", category: "Foot & ankle",
    aliases: ["lisfranc", "lisfranc injury", "lisfranc fracture", "tarsometatarsal injury", "tmt injury"], noun: "Lisfranc injury",
    rows: [
      { k: "A", d: "Total incongruity: all metatarsals displaced in one direction (lateral or dorsoplantar)." },
      { k: "B1", d: "Partial incongruity, medial: 1st ray displaced alone." },
      { k: "B2", d: "Partial incongruity, lateral: one or more lateral metatarsals displaced." },
      { k: "C1", d: "Divergent, partial: 1st ray medially, some lesser rays laterally." },
      { k: "C2", d: "Divergent, total: 1st ray medially, all lesser rays laterally." }
    ],
    mgmt: "Get weight-bearing (or stress) radiographs and CT. Look for the fleck sign (avulsion from the 2nd metatarsal base) and malalignment of the medial border of the 2nd metatarsal with the middle cuneiform. Any instability: ORIF (screws or bridge plates), or primary arthrodesis for purely ligamentous injuries.",
    pearl: "Plantar ecchymosis of the midfoot is a classic clue. Watch for foot compartment syndrome with high energy.",
    src: "Myerson MS, et al. Fracture dislocations of the tarsometatarsal joints. Foot Ankle. 1986;6(5):225–242 (PMID 3710321). Hardcastle PH, et al. J Bone Joint Surg Br. 1982;64(3):349–356 (PMID 7096403).",
    read: [["RG", "Ch 68 Fractures and Dislocations of the Midfoot and Forefoot (Hardcastle/Quénu–Küss)"], ["APL", "Tarso-metatarsal injuries, p. 930"], ["SAL", "Lisfranc's fracture-dislocations, p. 605"]]
  },
  {
    id: "fifthmt", title: "Fifth metatarsal base", subtitle: "Zones 1–3 (Lawrence and Botte)", category: "Foot & ankle",
    aliases: ["fifth metatarsal fracture", "5th metatarsal fracture", "jones fracture", "pseudo-jones", "dancer's fracture"], noun: "fifth metatarsal fracture", copyName: "Lawrence-Botte",
    rows: [
      { k: "Zone 1", m: ["1", "I"], d: "Tuberosity avulsion (peroneus brevis / lateral plantar fascia). Heals well: hard-soled shoe or boot, weight-bearing as tolerated." },
      { k: "Zone 2", m: ["2", "II"], d: "Jones fracture: metaphyseal-diaphyseal junction into the 4–5 intermetatarsal joint. Watershed blood supply. Non-weight-bearing cast vs early IM screw (athletes)." },
      { k: "Zone 3", m: ["3", "III"], d: "Proximal diaphyseal stress fracture. High nonunion rate; often IM screw. Look for cavovarus." }
    ],
    mgmt: "Distinguish a fracture from the apophysis in adolescents (the apophysis runs parallel to the shaft).",
    pearl: "",
    src: "Lawrence SJ, Botte MJ. Jones' fractures and related fractures of the proximal fifth metatarsal. Foot Ankle. 1993;14(6):358–365 (PMID 8406253).",
    read: [["RG", "Ch 68 Fractures and Dislocations of the Midfoot and Forefoot"], ["APL", "Fractures of the fifth metatarsal, p. 931"], ["SAL", "Fractures of the metatarsals, p. 605"]]
  },

  /* ---------------- Pediatrics ---------------- */
  {
    id: "latcondyle", title: "Lateral condyle (pediatric)", subtitle: "Milch and displacement (Weiss)", category: "Pediatrics",
    aliases: ["lateral condyle fracture", "lateral condylar fracture", "milch", "weiss classification"], weakAliases: ["weiss"], noun: "fracture", copyName: "Lateral condyle",
    rows: [
      { k: "Milch I", m: ["MILCHI"], d: "Fracture lateral to the trochlear groove, through the ossification center (SH IV)." },
      { k: "Milch II", m: ["MILCHII"], d: "Fracture into the trochlear groove (SH II pattern); elbow may be unstable." },
      { k: "1", m: ["I"], d: "Weiss 1: <2 mm displacement. Cast, with weekly x-rays (internal oblique view shows displacement best)." },
      { k: "2", m: ["II"], d: "Weiss 2: ≥2 mm with intact articular cartilage hinge (arthrogram). Closed reduction and percutaneous pinning possible." },
      { k: "3", m: ["III"], d: "Weiss 3: ≥2 mm with disrupted articular surface. Open reduction and fixation." }
    ],
    mgmt: "These fractures can displace late, so follow them closely. Complications: nonunion (traction from the extensor origin), cubitus valgus, tardy ulnar nerve palsy, lateral overgrowth (spurs).",
    pearl: "Salter lists the lateral condyle as the most common type IV physeal injury: it needs perfect reduction.",
    src: "Weiss JM, et al. A new classification system predictive of complications in surgically treated pediatric humeral lateral condyle fractures. J Pediatr Orthop. 2009;29(6):602–605 (PMID 19700990). Milch H. J Trauma. 1964;4:592–607 (PMID 14208785).",
    read: [["SAL", "Lateral condyle, p. 523"], ["APL", "Fractures of the lateral condyle, p. 761"], ["AO", "AO Pediatric (PCCF) distal humerus (13-E/M)"]]
  },
  {
    id: "medepicondyle", title: "Medial epicondyle (pediatric)", subtitle: "Avulsion and incarceration", category: "Pediatrics",
    aliases: ["medial epicondyle fracture", "medial epicondyle avulsion", "medial epicondylar fracture"],
    rows: [
      { k: "Minimally displaced", m: ["MINIMAL"], d: "Brief immobilization and early motion. Fibrous union is usually asymptomatic." },
      { k: "Displaced", d: "Debated: ORIF for throwing athletes, ulnar nerve symptoms, valgus instability, or large displacement. Measure on the axial or distal humerus view (AP underestimates displacement)." },
      { k: "Incarcerated", m: ["INCARCERATED"], d: "Fragment trapped in the joint (often after a spontaneously reduced dislocation): absolute indication for reduction and fixation." }
    ],
    mgmt: "About half occur with elbow dislocation. Check ulnar nerve function before and after reduction.",
    pearl: "Ossification order (CRITOE): capitellum, radial head, internal (medial) epicondyle, trochlea, olecranon, external (lateral) epicondyle. A 'trochlea' fragment without a medial epicondyle in place is the epicondyle in the joint.",
    src: "Salter 3e p. 523; Apley 9e p. 763. Consensus teaching.",
    read: [["SAL", "Medial epicondyle, p. 523"], ["APL", "Separation of the medial epicondyle, p. 763"]]
  },
  {
    id: "transitional", title: "Transitional ankle fractures", subtitle: "Tillaux and triplane", category: "Pediatrics",
    aliases: ["tillaux", "tillaux fracture", "juvenile tillaux", "triplane", "triplane fracture", "transitional fracture"],
    rows: [
      { k: "Tillaux", d: "SH III of the anterolateral distal tibial epiphysis (AITFL avulsion). Occurs as the physis closes centromedially first (~12–15 y)." },
      { k: "Triplane", d: "SH IV in three planes: SH III on the AP, SH II on the lateral. Two- or three-part variants." },
      { k: "Accept", m: ["ACCEPTABLE"], d: "Articular step or gap ≥2 mm after reduction (on CT) → ORIF." }
    ],
    mgmt: "Get a CT for both. Closed reduction (internal rotation) can work; fix if ≥2 mm remains. Little growth remains, so growth arrest matters less than joint congruity.",
    pearl: "",
    src: "Salter 3e pp. 507, 539; Apley 9e p. 918. Consensus teaching for the 2 mm criterion.",
    read: [["SAL", "Distal tibial epiphysis injuries (types II–V), p. 539 · triplane, p. 507"], ["APL", "Ankle fractures in children, p. 918"]]
  },
  {
    id: "tibialspine", title: "Meyers-McKeever", subtitle: "Tibial spine (eminence) fractures", category: "Pediatrics",
    aliases: ["tibial spine fracture", "tibial eminence fracture", "meyers-mckeever", "meyers mckeever", "meyers and mckeever"], noun: "tibial spine fracture",
    rows: [
      { k: "I", d: "Nondisplaced or minimally displaced. Cast or brace in extension or slight flexion." },
      { k: "II", d: "Anterior third elevated, posterior hinge intact. Try closed reduction in extension; fix if it doesn't reduce." },
      { k: "III", d: "Completely displaced. Arthroscopic or open reduction and fixation." },
      { k: "IV", d: "Zaricznyj: completely displaced and comminuted or rotated. Fixation." }
    ],
    mgmt: "Paediatric equivalent of an ACL tear (typically 8–14 y, bicycle fall). Look for meniscal or intermeniscal ligament entrapment under the fragment, which blocks reduction.",
    pearl: "Some residual laxity is common even after anatomic healing.",
    src: "Meyers MH, McKeever FM. Fracture of the intercondylar eminence of the tibia. J Bone Joint Surg Am. 1959;41-A(2):209–220 (PMID 13630956).",
    read: [["SAL", "Avulsion fracture of the anterior tibial spine, p. 542"], ["APL", "Fractured tibial spine, p. 883"]]
  },
  {
    id: "remodel", title: "Pediatric remodeling", subtitle: "What will and won't correct", category: "Pediatrics",
    aliases: ["remodeling", "pediatric remodeling", "fracture remodeling in children", "acceptable angulation children"],
    rows: [
      { k: "Corrects best", d: "Younger child · near a fast-growing physis (proximal humerus, distal radius, distal femur) · deformity in the plane of motion of the nearest joint." },
      { k: "Corrects poorly", d: "Midshaft angulation · deformity at right angles to joint motion (e.g. cubitus varus after a supracondylar fracture) · older children near maturity." },
      { k: "Never", d: "Rotational deformity does not remodel, whatever the age." },
      { k: "Side-to-side", m: ["BAYONET"], d: "Incomplete apposition and modest overlap remodel well in young children; femoral shaft overlap of 1–2 cm is accepted in young children (overgrowth)." }
    ],
    mgmt: "When deciding what to accept, weigh age, distance to the physis and plane of deformity. Distal forearm in a young child tolerates far more angulation than the midshaft.",
    pearl: "Salter: rotation never corrects; angulation in the plane of motion near the physis does.",
    src: "Salter 3e, special features of fractures in children, pp. 499–503.",
    read: [["SAL", "Spontaneous correction of residual deformities, pp. 500–502"], ["APL", "Fractures in children (physis), p. 727"]]
  },
  {
    id: "ddh", title: "DDH", subtitle: "Developmental dysplasia of the hip", category: "Pediatrics",
    aliases: ["ddh", "developmental dysplasia of the hip", "hip dysplasia", "congenital dislocation of the hip", "ortolani", "pavlik harness"], weakAliases: ["graf"],
    rows: [
      { k: "Ortolani", d: "Reduces a dislocated hip: abduct the flexed hip with pressure on the greater trochanter → 'clunk' of entry." },
      { k: "Barlow", d: "Provokes dislocation of an unstable hip: adduct the flexed hip with posterior pressure." },
      { k: "Graf", d: "Ultrasound (up to ~4–6 months). Alpha angle ≥60° normal (type I). Type II 43–59° (IIa physiological <3 months). Type III/IV decentered or dislocated." },
      { k: "0–6 months", m: ["PAVLIK"], d: "Pavlik harness. Check reduction with ultrasound; stop if not reduced within ~3–4 weeks (risk of Pavlik disease of the posterior acetabulum). Watch for femoral nerve palsy." },
      { k: "6–18 months", d: "Closed reduction + arthrogram + spica (with adductor tenotomy if needed); open reduction if it fails." },
      { k: "Older", d: "Open reduction ± femoral shortening ± pelvic osteotomy (e.g. Salter innominate)." }
    ],
    mgmt: "Risk factors: breech, family history, female, first-born, oligohydramnios, tight swaddling. After 3 months: limited abduction, Galeazzi sign (knee height), asymmetric folds. Use an AP pelvis after ~4–6 months (Hilgenreiner, Perkin lines, Shenton line, acetabular index).",
    pearl: "Bilateral dislocations can look symmetric: limited abduction is the key finding.",
    src: "Graf R. The diagnosis of congenital hip-joint dislocation by the ultrasonic compound treatment. Arch Orthop Trauma Surg. 1980;97(2):117–133 (PMID 7458597). Barlow TG. J Bone Joint Surg Br. 1962;44-B:292–301.",
    read: [["APL", "Developmental dysplasia of the hip, p. 498"], ["SAL", "Developmental dysplasia (dislocation and subluxation) of the hip, p. 146"]]
  },
  {
    id: "nat", title: "Non-accidental injury", subtitle: "Child abuse red flags", category: "Pediatrics",
    aliases: ["child abuse", "non-accidental injury", "nonaccidental injury", "battered child"],
    rows: [
      { k: "High specificity", m: ["HIGH"], d: "Classic metaphyseal lesions (corner or bucket-handle) · posterior rib fractures · scapular, spinous process and sternal fractures." },
      { k: "Moderate", d: "Multiple fractures, especially bilateral or of different ages · vertebral body and digital fractures · complex skull fractures." },
      { k: "History", d: "Delay in seeking care · changing or vague history · mechanism inconsistent with the injury or the child's development · femur fracture in a non-walking child." },
      { k: "Work-up", d: "Skeletal survey (repeat at ~2 weeks) under 2 years, head imaging as indicated, ophthalmology, and child-protection referral. Consider OI and metabolic bone disease." }
    ],
    mgmt: "Document carefully and objectively. Involve the safeguarding or child-protection team early. The child's safety comes before definitive orthopaedic treatment.",
    pearl: "Salter: at least a quarter of fractures under 3 years old have been estimated to result from abuse.",
    src: "Salter 3e, Child abuse, pp. 556–558. Consensus guidance (AAP/ACR skeletal survey).",
    read: [["SAL", "Child abuse, pp. 556–558"], ["APL", "Fractures in children (see index: non-accidental injury)"]]
  },

  /* ---------------- General ---------------- */
  {
    id: "nerveinjury", title: "Nerve injury (Seddon / Sunderland)", subtitle: "Grades and prognosis", category: "General",
    weakAliases: ["seddon", "sunderland"], aliases: ["neurapraxia", "neuropraxia", "axonotmesis", "neurotmesis", "nerve injury classification"],
    rows: [
      { k: "Neurapraxia", m: ["1", "I"], d: "Seddon; Sunderland 1. Conduction block (segmental demyelination). No Wallerian degeneration. Full recovery in days to weeks." },
      { k: "Axonotmesis", m: ["2", "II"], d: "Sunderland 2: axon divided, endoneurium intact. Wallerian degeneration; regrowth ~1 mm/day; good recovery." },
      { k: "3", m: ["III"], d: "Sunderland 3: endoneurium also disrupted. Recovery incomplete (mismatching)." },
      { k: "4", m: ["IV"], d: "Sunderland 4: perineurium disrupted, only epineurium intact (neuroma in continuity). Needs surgery." },
      { k: "Neurotmesis", m: ["5", "V"], d: "Sunderland 5: complete transection. Repair or graft." }
    ],
    mgmt: "Closed injury with a palsy: usually observe, with EMG/NCS at ~3 weeks for baseline and repeat at ~3 months. Explore if open, if the nerve is visibly divided, or if there's no recovery by the expected time (advancing Tinel). Tendon transfers for late deficits.",
    pearl: "Tinel sign advancing distally at roughly 1 mm/day suggests regeneration.",
    src: "Seddon HJ. Three types of nerve injury. Brain. 1943;66(4):237–288. Sunderland S. A classification of peripheral nerve injuries producing loss of function. Brain. 1951;74(4):491–516 (PMID 14895767).",
    read: [["APL", "Classification of nerve injuries, p. 271 · degree of injury, p. 273"], ["SAL", "Classification of nerve injuries, p. 328 · treatment, p. 329"], ["RG", "Ch 20 Principles of Nerve Injuries and Their Management"]]
  },
  {
    id: "healing", title: "Fracture healing", subtitle: "Perkins timetable, union and nonunion", category: "General",
    aliases: ["perkins timetable", "fracture healing", "union time", "nonunion", "non-union", "delayed union"],
    rows: [
      { k: "Perkins", d: "Spiral upper-limb fracture unites in ~3 weeks; double for consolidation; double again for the lower limb; double again for transverse fractures. Children faster." },
      { k: "Apley formula", m: ["APLEY"], d: "Spiral upper limb consolidates in ~6–8 weeks; lower limb twice as long; add 25% if not spiral or if femoral." },
      { k: "Hypertrophic", d: "Nonunion with abundant callus: biology OK, too much motion → more stability (e.g. compression plate, exchange nail)." },
      { k: "Atrophic", d: "Little or no callus: biology poor → debride, bone graft or biological stimulation, plus stable fixation. Rule out infection." },
      { k: "Oligotrophic", d: "Some callus, poor bridging: often displacement or gap; treat as atrophic." }
    ],
    mgmt: "Clinical union: no tenderness or movement at the site with load. Radiographic union: bridging of ≥3 of 4 cortices (e.g. RUST score for tibia).",
    pearl: "These times are rough guides. Base decisions on clinical and radiographic evidence of consolidation.",
    src: "Apley 9e, Union, consolidation and non-union, p. 690–692 (Perkins' timetable). Salter 3e, Time required for fracture healing, p. 433.",
    read: [["APL", "How fractures heal; union, consolidation and non-union, pp. 689–692 · delayed union and non-union, p. 716"], ["SAL", "Normal healing of fractures, p. 425 · time required for healing, p. 433"], ["RG", "Ch 2 Bone, Cartilage, and Tendon Healing · Ch 30 Principles of Nonunion and Bone Defect Treatment"]]
  },
  {
    id: "fatembolism", title: "Fat embolism syndrome", subtitle: "Gurd and Wilson criteria", category: "General",
    aliases: ["fat embolism", "fat embolism syndrome", "gurd criteria"],
    rows: [
      { k: "Major", d: "Petechial rash (axillae, conjunctivae, trunk) · respiratory insufficiency (hypoxaemia) · cerebral signs unrelated to head injury." },
      { k: "Minor", d: "Tachycardia · fever · retinal changes (fat or petechiae) · jaundice · renal changes (oliguria, fat in urine) · anaemia, thrombocytopenia, raised ESR, fat macroglobulinaemia." },
      { k: "Diagnosis", d: "Gurd and Wilson: ≥1 major + ≥4 minor criteria (plus fat macroglobulinaemia). Apley: PaO2 <8 kPa (60 mmHg) in the first 72 h after major trauma is suspicious." }
    ],
    mgmt: "Supportive: oxygen and ventilatory support (ARDS management), fluids. Early fracture stabilization of long-bone fractures lowers the risk.",
    pearl: "Typically 24–72 h after long-bone or pelvic fractures in young adults.",
    src: "Gurd AR, Wilson RI. The fat embolism syndrome. J Bone Joint Surg Br. 1974;56B(3):408–416 (PMID 4547466).",
    read: [["APL", "Fat embolism syndrome, p. 681"], ["SAL", "Initial and early complications of fractures, p. 465"], ["RG", "Ch 14 Management of the Multiply Injured Patient"]]
  },
  {
    id: "shock", title: "Hemorrhagic shock classes", subtitle: "ATLS classes I–IV", category: "General",
    aliases: ["hemorrhagic shock", "haemorrhagic shock", "shock class", "atls shock", "hypovolemic shock"],
    rows: [
      { k: "Class 1", m: ["I", "1"], d: "<15% blood volume (<750 mL in 70 kg). Minimal tachycardia; BP, pulse pressure and RR normal." },
      { k: "Class 2", m: ["II", "2"], d: "15–30% (750–1500 mL). HR >100, narrowed pulse pressure, cool pale skin, CRT >2 s, RR 20–30, anxious. Systolic BP maintained." },
      { k: "Class 3", m: ["III", "3"], d: "30–40% (1500–2000 mL). HR >120, systolic BP falls, RR >30, confused or agitated, oliguria." },
      { k: "Class 4", m: ["IV", "4"], d: ">40% (>2000 mL). HR >140, marked hypotension, very low urine output, lethargic. Immediately life-threatening." }
    ],
    mgmt: "Stop the bleeding (pelvic binder, tourniquet, splint long bones), permissive hypotension until hemorrhage control, balanced blood products / massive transfusion protocol, tranexamic acid early (within 3 h).",
    pearl: "Young patients and those on beta-blockers may not show tachycardia. A falling BP is a late sign.",
    src: "American College of Surgeons. Advanced Trauma Life Support (ATLS) Student Course Manual. Apley 9e p. 655 (classes of shock).",
    read: [["APL", "Circulation and shock, classes of shock, pp. 654–658"], ["RG", "Ch 14 Management of the Multiply Injured Patient"], ["SAL", "Emergency life support systems, p. 438"]]
  },
  {
    id: "cierny", title: "Cierny-Mader", subtitle: "Chronic osteomyelitis staging", category: "General",
    aliases: ["cierny-mader", "cierny mader", "chronic osteomyelitis", "osteomyelitis staging"], noun: "osteomyelitis",
    rows: [
      { k: "1", m: ["I"], d: "Anatomic type 1: medullary (e.g. infected IM nail, hematogenous)." },
      { k: "2", m: ["II"], d: "Type 2: superficial (cortical surface, under a soft-tissue defect)." },
      { k: "3", m: ["III"], d: "Type 3: localized, full-thickness cortical sequestrum; bone stays stable after debridement." },
      { k: "4", m: ["IV"], d: "Type 4: diffuse, through-and-through; unstable before or after debridement." },
      { k: "Host A", m: ["A"], d: "Normal host." },
      { k: "Host B", m: ["B", "BL", "BS"], d: "Compromised locally (BL: scarring, radiation, vascular disease) or systemically (BS: diabetes, smoking, malnutrition, immunosuppression)." },
      { k: "Host C", m: ["C"], d: "Treatment worse than the disease: palliative or suppressive care." }
    ],
    mgmt: "Stage = anatomic type + host class (e.g. 3B-L). Principles: optimize the host, radical debridement, dead-space management, stability, soft-tissue cover, culture-directed antibiotics.",
    pearl: "",
    src: "Cierny G 3rd, Mader JT, Penninck JJ. A clinical staging system for adult osteomyelitis. Clin Orthop Relat Res. 2003;(414):7–24 (PMID 12966271).",
    read: [["RG", "Ch 29 Osteomyelitis and Other Orthopaedic Infections (Table 29-3)"], ["APL", "Infection, Ch 2, p. 29"], ["SAL", "Inflammatory disorders of bones and joints, Ch 10, p. 207"]]
  },
  {
    id: "enneking", title: "Enneking (MSTS) staging", subtitle: "Bone and soft-tissue tumors", category: "General",
    aliases: ["enneking", "msts staging", "sarcoma staging", "bone tumor staging", "bone tumour staging"], noun: "musculoskeletal tumor", copyName: "Enneking stage",
    rows: [
      { k: "1", d: "Benign latent: well defined, grows slowly then stops, may heal spontaneously (e.g. NOF). Observe." },
      { k: "2", d: "Benign active: progressive growth limited by natural barriers (e.g. ABC). Curettage ± adjuvant." },
      { k: "3", d: "Benign aggressive: growth not limited by natural barriers (e.g. giant cell tumour). Extended curettage or wide excision." },
      { k: "IA", d: "Low-grade malignant, intracompartmental." },
      { k: "IB", d: "Low-grade, extracompartmental." },
      { k: "IIA", d: "High-grade, intracompartmental." },
      { k: "IIB", d: "High-grade, extracompartmental (most osteosarcomas at presentation)." },
      { k: "III", d: "Any grade with distant metastasis." }
    ],
    mgmt: "Margins: intralesional · marginal (through the reactive zone) · wide (cuff of normal tissue) · radical (whole compartment). Stage before biopsy, and have the biopsy done by (or with) the treating sarcoma surgeon, in line with the planned resection.",
    pearl: "A poorly placed biopsy can turn a limb-salvage case into an amputation.",
    src: "Enneking WF, Spanier SS, Goodman MA. A system for the surgical staging of musculoskeletal sarcoma. Clin Orthop Relat Res. 1980;(153):106–120 (PMID 7449206).",
    read: [["APL", "Tumours, Ch 9: staging, pp. 191–192"], ["SAL", "Neoplasms of musculoskeletal tissues, Ch 14, p. 379"], ["RG", "Ch 25 Pathologic Fractures"]]
  },
  {
    id: "periprostknee", title: "Lewis-Rorabeck", subtitle: "Periprosthetic supracondylar femur (TKA)", category: "Hip & pelvis",
    aliases: ["lewis-rorabeck", "lewis rorabeck", "rorabeck", "periprosthetic knee fracture", "periprosthetic distal femur"], noun: "periprosthetic distal femur fracture",
    rows: [
      { k: "I", d: "Nondisplaced, prosthesis intact. Often nonoperative or fixation." },
      { k: "II", d: "Displaced, prosthesis intact (well fixed). Retrograde nail (open-box femoral component) or locked plate." },
      { k: "III", d: "Displaced or not, prosthesis loose or failing. Revision (stemmed or distal femoral replacement)." }
    ],
    mgmt: "As with Vancouver: the key question is whether the component is well fixed. Check the femoral component design (open vs closed box) before planning a nail.",
    pearl: "",
    src: "Rorabeck CH, Taylor JW. Periprosthetic fractures of the femur complicating total knee arthroplasty. Orthop Clin North Am. 1999;30(2):265–277 (PMID 10196428).",
    read: [["RG", "Ch 59 Lower Extremity Periprosthetic Fractures"], ["APL", "Periprosthetic fractures, p. 865"], ["AO", "Periprosthetic fractures (UCS)"]]
  },
  {
    id: "scoliosis", title: "Adolescent idiopathic scoliosis", subtitle: "Cobb angle, Risser and treatment thresholds", category: "Spine",
    aliases: ["scoliosis", "adolescent idiopathic scoliosis", "cobb angle"], weakAliases: ["risser"],
    rows: [
      { k: "Risser", m: ["0", "1", "2", "3", "4", "5"], d: "Iliac apophysis ossifies lateral to medial: 1–4 progressive coverage, 5 fused (spinal maturity). Risser 0–2 = much growth left, highest progression risk." },
      { k: "<20–25°", m: ["OBSERVE"], d: "Observe with serial standing radiographs (every 4–6 months while growing)." },
      { k: "25–40/45°", m: ["BRACE"], d: "Brace if skeletally immature (Risser 0–2): full-time TLSO. Bracing slows progression; it does not correct the curve." },
      { k: ">40–50°", m: ["SURGERY"], d: "Posterior spinal fusion and instrumentation for progressing curves (Apley: >40° and progressing). Curves >50° tend to progress even after maturity." },
      { k: "Red flags", d: "Left thoracic curve, pain, rapid progression, neurological signs, abnormal abdominal reflexes, early onset: MRI for syrinx, Chiari or tumour." }
    ],
    mgmt: "Adams forward bend test with scoliometer (≥7° is a common referral threshold). Measure the Cobb angle on a standing PA film between the most tilted end vertebrae.",
    pearl: "Apley: adolescent thoracic curves are ~90% female and ~90% convex to the right.",
    src: "Apley 9e, Scoliosis, pp. 458–465. SRS/SOSORT consensus thresholds.",
    read: [["APL", "Scoliosis, p. 458 · Risser's sign, p. 461 · adolescent idiopathic scoliosis, p. 462"], ["SAL", "Idiopathic curvature of the spine (Ch 13 disorders of epiphyseal growth)"]]
  },
  {
    id: "sillence", title: "Sillence (osteogenesis imperfecta)", subtitle: "Clinical types I–IV", category: "Pediatrics",
    aliases: ["osteogenesis imperfecta", "brittle bone disease", "sillence"], weakAliases: ["oi"], noun: "osteogenesis imperfecta", copyName: "Sillence",
    rows: [
      { k: "I", d: "Mild, commonest (>50%). Blue sclerae, fractures from ~1–2 years, little deformity, hearing loss in adults. Autosomal dominant; normal life expectancy." },
      { k: "II", d: "Lethal perinatal: intra-uterine fractures, beaded ribs, respiratory failure." },
      { k: "III", d: "Severe, progressively deforming: multiple fractures, short stature, bowing, scoliosis; sclerae become white with age." },
      { k: "IV", d: "Moderate: white or grey sclerae, fractures and bowing, variable stature." }
    ],
    mgmt: "Bisphosphonates in moderate to severe disease reduce fractures. Telescoping (Fassier-Duval) intramedullary rods for recurrent fractures and bowing. Handle gently in theatre.",
    pearl: "Consider OI (and metabolic bone disease) before diagnosing non-accidental injury.",
    src: "Sillence DO, Senn A, Danks DM. Genetic heterogeneity in osteogenesis imperfecta. J Med Genet. 1979;16(2):101–116 (PMID 458828). Apley 9e p. 173.",
    read: [["APL", "Osteogenesis imperfecta, p. 173"], ["SAL", "Osteogenesis imperfecta (Ch 9 generalized disorders of bone, p. 183)"]]
  },
  {
    id: "gmfcs", title: "GMFCS (cerebral palsy)", subtitle: "Gross Motor Function Classification System", category: "Pediatrics",
    aliases: ["gmfcs", "gross motor function classification", "cerebral palsy"], noun: "cerebral palsy", copyName: "GMFCS",
    rows: [
      { k: "I", d: "Walks without limitations; limited speed, balance and coordination." },
      { k: "II", d: "Walks with limitations (long distances, uneven ground, stairs need a rail)." },
      { k: "III", d: "Walks with a hand-held mobility device; wheelchair for long distances." },
      { k: "IV", d: "Self-mobility limited; may use powered mobility; walks short distances with assistance at most." },
      { k: "V", d: "Transported in a manual wheelchair; very limited head and trunk control." }
    ],
    mgmt: "GMFCS rises with hip displacement risk: hip surveillance radiographs (migration percentage) are vital at levels III–V. Single-event multilevel surgery suits ambulatory (I–III) children.",
    pearl: "Grade usual performance, not best performance.",
    src: "Palisano RJ, Rosenbaum P, Bartlett D, Livingston MH. Content validity of the expanded and revised GMFCS. Dev Med Child Neurol. 2008;50(10):744–750 (PMID 18834387; cited in Apley).",
    read: [["APL", "Cerebral palsy, Ch 10 (GMFCS p. 237)"], ["SAL", "Cerebral palsy (Ch 12 neuromuscular disorders, p. 303)"]]
  },
  {
    id: "blount", title: "Blount disease (tibia vara)", subtitle: "Infantile vs adolescent; Langenskiöld", category: "Pediatrics",
    aliases: ["blount", "blount's disease", "blounts disease", "tibia vara", "langenskiold", "langenskiöld", "drennan angle"],
    rows: [
      { k: "Physiological", m: ["PHYSIOLOGIC"], d: "Bow legs up to ~2 years, then valgus peaks at ~3–4, adult alignment by ~7. Symmetric, gradual, smooth curve." },
      { k: "Infantile", d: "Onset <4 years, often bilateral, early walkers, obesity. Metaphyseal-diaphyseal angle (Drennan) >16° suggests Blount (<10° usually physiological)." },
      { k: "Adolescent", d: "Onset >10 years, often unilateral, obesity. Usually guided growth or osteotomy." },
      { k: "Langenskiöld", m: ["I", "II", "III", "IV", "V", "VI"], d: "Stages I–VI of progressive medial metaphyseal beaking and epiphyseal depression. VI = bony bar across the medial physis." }
    ],
    mgmt: "Infantile: KAFO bracing may work in early stages (<3 years). Proximal tibial valgus osteotomy before age ~4 if progressive. Late stages: bar resection, elevation of the medial plateau, or guided growth.",
    pearl: "",
    src: "Langenskiöld A. Tibia vara. Acta Chir Scand. 1952;103:1–22. Apley 9e p. 556; Salter 3e p. 364.",
    read: [["APL", "Blount's disease, p. 556 · bow legs and knock knees in children, p. 554"], ["SAL", "Tibia vara (Blount's disease), p. 364 · bow legs, p. 125"]]
  }
  ];
  if (typeof ORTHOLENS_CARDS !== "undefined") Array.prototype.push.apply(ORTHOLENS_CARDS, C);
})();
