/* Common orthopedic CPT codes for case-log autocomplete.
 * Descriptions are shortened. Codes change: verify against the current CPT book or your coder before submitting.
 * [code, short description, category]
 */
var ORTHOLENS_CPT = [
  // Trauma: hip & femur
  ["27235", "Percutaneous fixation femoral neck fracture (cannulated screws)", "Trauma"],
  ["27236", "Femoral neck fracture, hemiarthroplasty (prosthetic replacement)", "Trauma"],
  ["27244", "Intertrochanteric/subtrochanteric femur fracture, plate/screw (sliding hip screw)", "Trauma"],
  ["27245", "Intertrochanteric/subtrochanteric femur fracture, intramedullary nail", "Trauma"],
  ["27506", "Femoral shaft fracture, intramedullary nail", "Trauma"],
  ["27507", "Femoral shaft fracture, plate/screws", "Trauma"],
  ["27511", "Distal femur (supracondylar/transcondylar) fracture ORIF", "Trauma"],
  ["27513", "Distal femur fracture with intercondylar extension ORIF", "Trauma"],
  ["27495", "Prophylactic fixation femur (impending pathologic fracture)", "Trauma"],
  ["27252", "Closed reduction hip dislocation, under anesthesia", "Trauma"],
  // Trauma: pelvis
  ["27216", "Percutaneous fixation posterior pelvic ring (SI screw)", "Trauma"],
  ["27217", "ORIF anterior pelvic ring (symphysis/rami)", "Trauma"],
  ["27218", "ORIF posterior pelvic ring", "Trauma"],
  // Trauma: knee & leg
  ["27524", "Patella fracture ORIF", "Trauma"],
  ["27535", "Tibial plateau fracture ORIF, unicondylar", "Trauma"],
  ["27536", "Tibial plateau fracture ORIF, bicondylar", "Trauma"],
  ["27758", "Tibial shaft fracture, plate/screws", "Trauma"],
  ["27759", "Tibial shaft fracture, intramedullary nail", "Trauma"],
  ["27827", "Pilon / tibial plafond fracture ORIF, tibia only", "Trauma"],
  ["27828", "Pilon / tibial plafond fracture ORIF, tibia and fibula", "Trauma"],
  // Trauma: ankle & foot
  ["27766", "Medial malleolus fracture ORIF", "Foot & ankle"],
  ["27792", "Distal fibula (lateral malleolus) fracture ORIF", "Foot & ankle"],
  ["27814", "Bimalleolar ankle fracture ORIF", "Foot & ankle"],
  ["27822", "Trimalleolar ankle fracture ORIF, without posterior lip fixation", "Foot & ankle"],
  ["27823", "Trimalleolar ankle fracture ORIF, with posterior lip fixation", "Foot & ankle"],
  ["27829", "Syndesmosis fixation (distal tibiofibular joint)", "Foot & ankle"],
  ["28415", "Calcaneus fracture ORIF", "Foot & ankle"],
  ["28445", "Talus fracture ORIF", "Foot & ankle"],
  ["28485", "Metatarsal fracture ORIF", "Foot & ankle"],
  // Trauma: upper limb
  ["23515", "Clavicle fracture ORIF", "Trauma"],
  ["23615", "Proximal humerus fracture ORIF", "Trauma"],
  ["23616", "Proximal humerus fracture, prosthetic replacement", "Trauma"],
  ["23655", "Closed reduction shoulder dislocation, under anesthesia", "Trauma"],
  ["24515", "Humeral shaft fracture, plate/screws", "Trauma"],
  ["24516", "Humeral shaft fracture, intramedullary nail", "Trauma"],
  ["24685", "Olecranon fracture ORIF", "Trauma"],
  ["25605", "Distal radius fracture, closed reduction", "Hand & wrist"],
  ["25607", "Distal radius fracture ORIF, extra-articular", "Hand & wrist"],
  ["25608", "Distal radius fracture ORIF, intra-articular, 2 fragments", "Hand & wrist"],
  ["25609", "Distal radius fracture ORIF, intra-articular, 3+ fragments", "Hand & wrist"],
  // Trauma: general
  ["11010", "Debridement open fracture: skin and subcutaneous tissue", "Trauma"],
  ["11011", "Debridement open fracture: skin, subcutaneous, muscle/fascia", "Trauma"],
  ["11012", "Debridement open fracture: including bone", "Trauma"],
  ["20690", "External fixator, uniplanar", "Trauma"],
  ["20692", "External fixator, multiplanar", "Trauma"],
  ["20680", "Removal of implant, deep", "Trauma"],
  ["27880", "Below-knee amputation", "Trauma"],
  ["27590", "Above-knee amputation", "Trauma"],
  // Arthroplasty
  ["27130", "Total hip arthroplasty", "Arthroplasty"],
  ["27134", "Revision total hip arthroplasty, both components", "Arthroplasty"],
  ["27447", "Total knee arthroplasty", "Arthroplasty"],
  ["27486", "Revision total knee arthroplasty, one component", "Arthroplasty"],
  ["27487", "Revision total knee arthroplasty, all components", "Arthroplasty"],
  ["23472", "Total shoulder arthroplasty (anatomic or reverse)", "Arthroplasty"],
  ["27310", "Knee arthrotomy (e.g. I&D for infection)", "Arthroplasty"],
  // Sports
  ["29880", "Knee arthroscopy, medial AND lateral meniscectomy", "Sports"],
  ["29881", "Knee arthroscopy, medial OR lateral meniscectomy", "Sports"],
  ["29882", "Knee arthroscopy, meniscus repair, medial OR lateral", "Sports"],
  ["29883", "Knee arthroscopy, meniscus repair, medial AND lateral", "Sports"],
  ["29888", "Arthroscopic ACL reconstruction", "Sports"],
  ["29806", "Shoulder arthroscopy, capsulorrhaphy (e.g. Bankart)", "Sports"],
  ["29826", "Shoulder arthroscopy, subacromial decompression (add-on)", "Sports"],
  ["29827", "Shoulder arthroscopy, rotator cuff repair", "Sports"],
  // Hand
  ["64721", "Carpal tunnel release, open", "Hand & wrist"],
  ["29848", "Carpal tunnel release, endoscopic", "Hand & wrist"],
  ["26055", "Trigger finger release", "Hand & wrist"],
  ["25628", "Scaphoid fracture ORIF", "Hand & wrist"],
  ["26615", "Metacarpal fracture ORIF", "Hand & wrist"],
  ["26735", "Phalanx shaft fracture ORIF", "Hand & wrist"],
  // Spine
  ["22551", "Anterior cervical discectomy and fusion, single level", "Spine"],
  ["63047", "Lumbar laminectomy/decompression, single level", "Spine"],
  ["22612", "Posterolateral lumbar fusion, single level", "Spine"],
  ["22630", "Posterior lumbar interbody fusion, single level", "Spine"],
  // Pediatrics
  ["24538", "Supracondylar humerus fracture, percutaneous pinning", "Pediatrics"],
  ["27176", "SCFE in situ pinning", "Pediatrics"],
  ["27606", "Percutaneous Achilles tenotomy, under general anesthesia", "Pediatrics"]
];
var ORTHOLENS_CASE_CATS = ["Trauma", "Arthroplasty", "Sports", "Hand & wrist", "Foot & ankle", "Spine", "Pediatrics", "Oncology", "Other"];
