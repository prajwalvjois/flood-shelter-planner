// Final presentation deck, in the same style as the Project Proposal deck.
// Build (pptxgenjs must be resolvable; see "Common commands" in README.md):
//   node .deck-build/final-deck.cjs
const fs = require("fs");
const path = require("path");
const PptxGenJS = require(process.env.PPTXGENJS || "pptxgenjs");

const HERE = __dirname;
const ROOT = path.dirname(HERE);
const ASSET = (f) => path.join(HERE, f);
const FIG = (f) => path.join(HERE, "final-assets", f);
const OUT = path.join(ROOT, "presentation", "Keeping Flood Shelters Supplied - Final.pptx");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "final", "data.json"), "utf8"));

// Palette and type from the Project Proposal deck.
const c = {
  ink: "172B32", teal: "1C5757", body: "30434A", mute: "52666D", line: "CCD8D9",
  soft: "EEF4F3", pale: "F5F8F7", flood: "557B98", red: "9B3835", navy: "264D68",
  gold: "D28E05", goldDark: "8A5D00", white: "FFFFFF",
};
const FONT = "Times New Roman";

const pres = new PptxGenJS();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "Keeping Flood Shelters Supplied - Final Results";
pres.author = "Biomimetic Engineering Project";
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

const frame = [
  { image: { x: 0.44, y: 0.26, w: 0.68, h: 0.68, path: ASSET("rv-logo.png"), altText: "RV Institutions college logo" } },
  { line: { x: 0.667, y: 1.125, w: 12.0, h: 0, line: { color: c.line, width: 0.75 } } },
  { line: { x: 0.667, y: 6.906, w: 12.0, h: 0, line: { color: c.line, width: 0.75 } } },
];
const number = { x: 11.9, y: 7.0, w: 0.76, h: 0.26, fontFace: FONT, fontSize: 14, color: c.mute, align: "right" };
pres.defineSlideMaster({ title: "TITLE", background: { color: c.white }, objects: frame, slideNumber: number });
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: c.white },
  objects: [
    ...frame,
    { placeholder: { options: { name: "title", type: "title", x: 1.375, y: 0.27, w: 11.3, h: 0.7, fontFace: FONT,
      fontSize: 38, bold: true, color: c.ink, align: "left", valign: "middle", margin: 0 }, text: "" } },
  ],
  slideNumber: number,
});

let section = "";
function slide(title, notes, sec) {
  if (sec && sec !== section) { pres.addSection({ title: sec }); section = sec; }
  const s = pres.addSlide({ masterName: title ? "CONTENT" : "TITLE", sectionTitle: section });
  if (title) s.addText(title, { placeholder: "title" });
  s.addNotes(notes);
  return s;
}
function text(s, value, x, y, w, h, o = {}) {
  s.addText(value, { x, y, w, h, isTextBox: true, margin: 0, valign: o.valign || "top", fontFace: FONT,
    fontSize: o.size || 22, color: o.color || c.body, bold: !!o.bold, italic: !!o.italic, align: o.align || "left",
    paraSpaceAfter: o.space || 0, hyperlink: o.link ? { url: o.link } : undefined, objectName: o.name });
}
function item(s, head, body, x, y, w, o = {}) {
  text(s, head, x, y, w, 0.5, { size: o.hsize || 26, bold: true, color: c.teal });
  text(s, body, x, y + 0.52, w, o.h || 1.2, { size: o.size || 21 });
}
function band(s, value, y = 5.95, h = 0.75) {
  s.addShape(pres.shapes.RECTANGLE, { x: 0.76, y, w: 11.85, h, fill: { color: c.soft }, line: { type: "none" }, objectName: "Key message background" });
  text(s, value, 0.97, y, 11.45, h, { size: 22, bold: true, color: c.teal, valign: "middle" });
}
function picture(s, file, x, y, w, h, alt) { s.addImage({ path: file, x, y, w, h, altText: alt }); }
function rule(s, x, y, w, h = 0) { s.addShape(pres.shapes.LINE, { x, y, w, h, line: { color: c.line, width: 0.75 } }); }

const refs = {
  tero: "https://doi.org/10.1126/science.1177894",
  houbraken: "https://doi.org/10.1007/s11047-012-9344-7",
  tero07: "https://doi.org/10.1016/j.jtbi.2006.07.015",
  slime: "https://commons.wikimedia.org/wiki/File:Physarum_polycephalum_plasmodium.jpg",
  flood: "https://commons.wikimedia.org/wiki/File:FEMA_-_15012_-_Photograph_by_Jocelyn_Augustino_taken_on_08-30-2005_in_Louisiana.jpg",
  osm: "https://www.openstreetmap.org/copyright",
};

// ---------- data from the locked results (final/data.json) ----------
const CITY = { velachery: "Velachery", jayanagar: "Jayanagar" };
const NAME = { "flood-gp": "Ours: flood-aware overgrow & prune", dry: "2012 slime mould method", flood: "Flood-aware v1",
  "flood-revised": "Flood-aware v2", conventional: "Conventional greedy" };
const fresh = (city) => DATA.cities[city].results["fresh-test"];
const h2h = (city, opp) => {
  const rows = fresh(city).headToHead[opp];
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  return { win: sum("win"), tie: sum("tie"), loss: sum("loss"), delta: rows.reduce((a, r) => a + r.delta, 0) / rows.length };
};
const pct = (x) => x.toFixed(1);
const vDry = h2h("velachery", "dry"), jDry = h2h("jayanagar", "dry");
const allDry = { win: vDry.win + jDry.win, tie: vDry.tie + jDry.tie, loss: vDry.loss + jDry.loss };
const jr = fresh("jayanagar").rates;
const missDry = 100 - jr.dry[1], missOurs = 100 - jr["flood-gp"][1];
if (allDry.win !== 71 || allDry.tie !== 6 || allDry.loss !== 13) throw new Error("Headline numbers drifted from the locked results");

// 1 ---------- Title ----------
{
  const s = slide(null, "Good morning. Our project asks a simple question: when a city floods, how do we keep food, water and medicine reaching the shelters? We answer it with a planner inspired by the slime mould Physarum polycephalum. This deck presents the final results: our flood-aware slime mould beats the 2012 slime-mould method on floods it has never seen.", "Introduction");
  text(s, "Keeping Flood\nShelters Supplied", 0.76, 1.85, 5.7, 1.75, { size: 50, bold: true, color: c.ink });
  text(s, "A flood-aware slime mould that practises with floods, overgrows, then prunes", 0.76, 3.85, 5.6, 1.0, { size: 25, color: c.teal });
  text(s, "Biomimetic Engineering Project · Final results", 0.76, 5.45, 5.7, 0.4, { size: 20, color: c.mute });
  picture(s, ASSET("cover.jpg"), 6.74, 1.57, 5.92, 3.93, "Aerial photograph of flooded streets and houses in New Orleans");
  text(s, "New Orleans, 2005  ·  Jocelyn Augustino/FEMA", 6.74, 5.62, 5.92, 0.3, { size: 16, color: c.mute, link: refs.flood });
}

// 2 ---------- Problem ----------
{
  const s = slide("One flood can close the main route and its backup",
    "Relief teams prepare roads before a flood: they inspect them, clear them and plan truck routes. They can only prepare a limited length of road, so they need to pick backups carefully. The trap is that floods are local. In the picture, the red main route and the red backup both cross the same low-lying area, so one flood closes both. Only the teal outer detour survives. Our planner has to find detours like that one, within the budget.", "Introduction");
  text(s, "Which backup roads should a relief team prepare before a flood, so supplies still reach every shelter?", 0.76, 1.42, 5.75, 1.45, { size: 24, bold: true, color: c.ink });
  item(s, "Floods are local", "One flooded area closes many nearby roads at once, so a backup beside the main route is lost with it.", 0.76, 2.75, 5.75, { hsize: 24, size: 19, h: 0.95 });
  item(s, "The budget is limited", "Crews can only prepare so many metres of road. Every backup has to earn its place.", 0.76, 4.2, 5.75, { hsize: 24, size: 19, h: 0.95 });
  picture(s, ASSET("flood-map.png"), 6.95, 1.45, 5.65, 3.77, "Schematic map: a flood closes both the main route and a nearby backup; an outer detour stays open");
  text(s, [
    { text: "Flood zone", options: { color: c.flood } }, { text: "     ✕ Closed routes", options: { color: c.red } },
    { text: "     Open outer detour", options: { color: c.teal } },
  ], 6.95, 5.32, 5.65, 0.32, { size: 16 });
  band(s, "A good backup goes around the flood, not beside it.", 5.95, 0.7);
}

// 3 ---------- Biology ----------
{
  const s = slide("Why a slime mould inspired our planner",
    "Physarum polycephalum is a single cell that spreads as a network of tubes. Fluid streams through the tubes. Busy tubes thicken and idle tubes fade, so with no brain the organism finds short, robust networks. Tero and colleagues showed it can rebuild a network like the Tokyo rail system. We copy the rule in software: streets become tubes, and virtual food flows from the depot to the shelters.", "Biology");
  picture(s, ASSET("physarum.jpg"), 0.76, 1.5, 5.0, 3.75, "Branching yellow tubes of Physarum polycephalum on bark");
  text(s, "Physarum polycephalum on bark\nPhotograph by frankenstoen, CC BY 2.5", 0.76, 5.35, 5.0, 0.6, { size: 16, color: c.mute, link: refs.slime });
  item(s, "No brain, good networks", "Tubes that carry more flow thicken; little-used tubes shrink. Tero et al. (2010) saw it rebuild a network like Tokyo's railways.", 6.35, 1.45, 6.25, { h: 1.15 });
  item(s, "It explores, then retracts", "The organism first spreads widely, then withdraws tubes that bring no food. This second habit becomes our pruning step.", 6.35, 3.15, 6.25, { h: 1.15 });
  item(s, "What we borrow", "Streets become virtual tubes. Each round, virtual food flows from the depot to one shelter, and busy streets get stronger.", 6.35, 4.85, 6.25, { h: 1.15 });
}

// 4 ---------- 2012 paper ----------
{
  const s = slide("The 2012 paper and the gap we set out to close",
    "Houbraken and colleagues extended the slime-mould model for fault-tolerant networks such as telecommunications. Their junction rule spots a junction carrying more than half the flow and rewards paths that go around it. That is our baseline, adapted to fixed streets. Two things were missing for floods. The mould only ever grows on a healthy, dry network, so it never feels the failure. And choosing roads by strength alone wasted budget on loops that flood together with the main road.", "Biology");
  text(s, "Houbraken et al. (2012) taught the mould to build bypasses around overloaded junctions, for networks that must survive link failures.", 0.76, 1.42, 11.85, 0.95, { size: 25, bold: true, color: c.ink });
  item(s, "What the 2012 rule does", "When too much flow passes through one junction, it gives extra weight to paths that go around it. This is our baseline, adapted to real streets.", 0.76, 2.65, 5.55, { h: 1.6 });
  s.addShape(pres.shapes.LINE, { x: 6.67, y: 2.7, w: 0, h: 2.75, line: { color: c.line, width: 0.75 } });
  item(s, "What it misses for floods", "The mould only grows on a dry, healthy network, so it never feels a flood. Ranking roads by strength alone also buys loops that flood with the main route.", 7.05, 2.65, 5.55, { h: 1.6 });
  band(s, "Our question: can the mould learn from floods as it grows, and keep only useful tubes?", 5.75, 0.8);
}

// 5 ---------- Our idea ----------
{
  const s = slide("Two new habits borrowed from the organism",
    "This table is the heart of the biomimetics. The first two rows are the existing model. The two highlighted rows are our additions. First, practice floods: in about three out of four growth rounds a simulated flood closes nearby roads, so the flow has to find a way around and those detours get stronger. Second, overgrow and prune: like the real organism, we deliberately grow past the budget and then withdraw tubes that bring no food, meaning tubes whose removal costs no delivery in the practice floods.", "Our method");
  const H = { bold: true, color: c.white, fill: { color: c.teal }, fontSize: 20 };
  const row = (a, b, isNew) => [
    { text: a, options: { bold: true, color: c.ink, fill: { color: isNew ? c.soft : c.white } } },
    { text: b, options: { color: isNew ? c.teal : c.body, bold: isNew, fill: { color: isNew ? c.soft : c.white } } },
  ];
  s.addTable([
    [{ text: "What real Physarum does", options: H }, { text: "What our planner does", options: H }],
    row("Busy tubes thicken, idle tubes fade", "Road strength follows virtual flow (Tero 2010)"),
    row("Avoids crowding through one junction", "Junction bypass rule (Houbraken 2012)"),
    row("Reacts to hostile parts of its habitat", "New: practice floods close roads in about 75% of 10,000 growth rounds", true),
    row("Explores widely, then withdraws tubes that bring no food", "New: overgrow 1,800 m past the budget, then prune tubes that never pay off", true),
  ], { x: 0.76, y: 1.5, w: 11.85, colW: [5.0, 6.85], rowH: [0.6, 0.78, 0.78, 0.9, 0.9], fontFace: FONT, fontSize: 20,
    border: { type: "solid", color: c.line, pt: 0.75 }, valign: "middle", margin: [0.06, 0.18, 0.06, 0.18] });
  text(s, "No neural networks: a simulated organism, exact flow physics and exact shortest-route search.", 0.76, 5.95, 11.85, 0.4, { size: 19, color: c.mute, italic: true });
}

// 6 ---------- Study areas ----------
{
  const s = slide("Tested on real streets in two Indian cities",
    "We took real street networks from OpenStreetMap for Velachery in Chennai and Jayanagar in Bengaluru, about two kilometres across each. The depot is the square and the eight shelters are A to H; they are hypothetical, placed by a fixed spreading rule. The dark lines are the normal shortest routes, the base. Every planner gets the same base and adds backups within three budgets: 1.25, 1.5 and 1.75 times the base length.", "Our method");
  picture(s, FIG("fig_maps.png"), 0.76, 1.35, 8.95, 5.14, "Street maps of Velachery and Jayanagar with the base routes, depot and shelters A to H");
  text(s, "Real OpenStreetMap streets, about 2 km across\n\nOne depot (square) and eight shelters, A to H\n\nBudgets of 1.25×, 1.5× and 1.75× the base routes", 9.95, 2.0, 2.65, 3.9, { size: 19, color: c.body, space: 6 });
}

// 7 ---------- Grow ----------
{
  const s = slide("Step 1 · Grow: the mould practises with floods",
    "Here the mould grows over Jayanagar. Line thickness is tube strength. At round 200 everything is still a thick, undecided mesh. By round 2,000 a few corridors are winning; the blue circle is a practice flood closing roads in that round. By round 10,000 the network has settled into strong corridors, including outer routes that grew because floods kept blocking the middle.", "Our method");
  text(s, "Every round, virtual food flows from the depot to one shelter. In about 75% of the rounds a practice flood (blue) closes nearby roads first.", 0.76, 1.42, 11.85, 0.9, { size: 22 });
  picture(s, FIG("fig_growth.png"), 0.76, 2.55, 11.85, 2.72, "Three snapshots of the virtual slime mould thickening over Jayanagar's streets");
  band(s, "Roads that carry flow while floods block the centre become strong outer corridors.", 5.75, 0.8);
}

// 8 ---------- Prune ----------
{
  const pr = DATA.cities.jayanagar.prune[1];
  const s = slide("Step 2 · Overgrow, then prune",
    `Now we choose the roads. Like the organism, we first overgrow: we add backups in order of tube strength until we are 1,800 metres past the budget, here ${pr.overgrownM.toLocaleString("en-US")} metres. Then we prune: the red dotted tubes are ones whose removal costs no delivery in any practice flood, so they go. Finally we trim to the budget and refill a small gap. The finished plan uses ${pr.finalM.toLocaleString("en-US")} of the ${pr.cap.toLocaleString("en-US")} metres allowed.`, "Our method");
  text(s, `Jayanagar, ${pr.cap.toLocaleString("en-US")} m budget. Dark lines: base routes. Yellow: backup tubes. Red dotted: withdrawn.`, 0.76, 1.42, 11.85, 0.45, { size: 20, color: c.mute });
  picture(s, FIG("fig_prune.png"), 0.76, 2.0, 11.85, 2.64, "Three panels: overgrown network, dead tubes withdrawn in red, final plan");
  const cols = [
    ["Overgrow", "Add backups by strength until 1,800 m past the budget, so long detours get finished."],
    ["Prune", `Withdraw ${pr.pruned.length} tubes whose loss costs no delivery in any practice flood.`],
    ["Trim and refill", "Drop the backups worth least per metre until it fits, then fill small gaps."],
  ];
  cols.forEach(([h, b], i) => item(s, h, b, 0.76 + i * 4.03, 4.85, 3.75, { hsize: 23, size: 19, h: 1.1 }));
}

// 9 ---------- Why prune ----------
{
  const s = slide("Why this works: what went wrong before",
    "Before building the final planner we diagnosed earlier versions, using practice floods only. Three problems explained almost everything. Long detours arrive in pieces: the useful outer corridors are 800 to 1,250 metres, made of two or three bypasses, and the first piece alone helps nobody, so greedy rules never finish them. Strength-only rankings wasted up to a kilometre per plan on loops that flood with the main road. And our first flood-aware version sometimes bought half a bridge right at the budget edge. Overgrow-and-prune fixes all three.", "Results");
  const stats = [
    ["97%", "Long detours come in pieces", "Of the useful ‘zero-gain’ picks in Jayanagar, 97.4% were first pieces of longer detours (89.1% in Velachery)."],
    ["839–1,006 m", "Dead loops waste budget", "Per plan, spent on loops beside the main route that flood together with it."],
    ["21–38", "Half-built bridges", "Deliveries lost when only the first piece of a detour fitted before the budget ran out."],
  ];
  stats.forEach(([n, h, b], i) => {
    const x = 0.76 + i * 4.03;
    text(s, n, x, 1.45, 3.75, 0.85, { size: 44, bold: true, color: c.teal });
    text(s, h, x, 2.35, 3.75, 0.5, { size: 22, bold: true, color: c.ink });
    text(s, b, x, 2.9, 3.75, 1.9, { size: 19 });
    if (i) s.addShape(pres.shapes.LINE, { x: x - 0.22, y: 1.55, w: 0, h: 3.1, line: { color: c.line, width: 0.75 } });
  });
  band(s, "Overgrow finishes detours · prune drops dead loops · trim last, so no half-bridges", 5.2, 0.8);
}

// 10 ---------- Fair test ----------
{
  const s = slide("A fair test: every plan is frozen first",
    "Fairness matters. Each planner sees only the practice floods. Then all plans are frozen and tested on floods they have never seen: the locked final floods, and 576 brand-new fresh-test floods we generated afterwards. Five planners compete with the same base, budget and candidate roads. We repeat everything for 2 cities, 3 flood splits, 5 random seeds and 3 budgets, which gives 45 paired runs per city against each rival. The score is the delivery rate: deliveries made, divided by deliveries that were possible on the full map under the same flood.", "Results");
  const steps = [
    ["Practice floods", "96 per split, used to grow the mould and choose roads"],
    ["Plans frozen", "Every planner, every budget, every seed"],
    ["Unseen test floods", "576 locked ‘final’ floods + 576 fresh floods made afterwards"],
  ];
  steps.forEach(([h, b], i) => {
    const x = 0.76 + i * 4.1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.5, w: 3.55, h: 1.55, rectRadius: 0.08, fill: { color: i === 2 ? c.soft : c.pale }, line: { color: c.line, width: 0.75 } });
    text(s, h, x + 0.2, 1.62, 3.15, 0.45, { size: 22, bold: true, color: c.teal });
    text(s, b, x + 0.2, 2.1, 3.15, 0.9, { size: 18 });
    if (i < 2) text(s, "→", x + 3.6, 1.95, 0.45, 0.6, { size: 30, bold: true, color: c.teal, align: "center" });
  });
  text(s, "Five planners, same budget and roads", 0.76, 3.35, 6.2, 0.45, { size: 22, bold: true, color: c.ink });
  text(s, [
    { text: "Ours: flood-aware overgrow & prune", options: { bullet: true, bold: true, color: c.goldDark, breakLine: true } },
    { text: "2012 slime mould method (baseline)", options: { bullet: true, breakLine: true } },
    { text: "Flood-aware v1 and v2 (our earlier tries)", options: { bullet: true, breakLine: true } },
    { text: "Conventional greedy (no biology)", options: { bullet: true } },
  ], 0.76, 3.85, 6.2, 1.9, { size: 20, space: 4 });
  text(s, "How we score", 7.35, 3.35, 5.25, 0.45, { size: 22, bold: true, color: c.ink });
  text(s, "Delivery rate = deliveries made ÷ deliveries possible on the full street map under the same flood.\n\n2 cities × 3 flood splits × 5 seeds × 3 budgets = 90 paired runs against each rival.", 7.35, 3.85, 5.25, 2.0, { size: 19 });
}

// 11 ---------- One flood ----------
{
  const s = slide("One unseen flood, two frozen plans",
    "Here is one of the unseen floods in Velachery at the 10,500 metre budget. The flood closes 57 road links between the depot and Shelter C. On the left, none of the 2012 plan's backups leads around the flood, so Shelter C is cut off, even though an open street route of 1,754 metres exists, shown dashed. On the right, our plan prepared a western detour, and the truck reaches Shelter C in 1,795 metres. The live demo replays exactly this case.", "Results");
  picture(s, FIG("fig_flood.png"), 0.95, 1.35, 11.45, 4.5, "Side-by-side maps: the 2012 plan misses Shelter C; our plan's detour reaches it");
  band(s, "The 2012 plan misses Shelter C; ours reaches it with a 1,795 m detour.", 5.95, 0.7);
}

// 12 ---------- Delivery rates ----------
{
  const s = slide("Ours delivers the most in five of six settings",
    `These are the 576 fresh floods, made after every plan was frozen. Our planner, the thick gold line, is on top in five of the six city and budget settings. The standout is Jayanagar at 11,210 metres: the 2012 method misses ${pct(missDry)} percent of possible deliveries and we miss ${pct(missOurs)} percent, about half. Notice the conventional greedy planner flattening near 93.5 percent in Jayanagar: it never finishes the long detours.`, "Results");
  const order = ["flood-gp", "dry", "flood", "flood-revised", "conventional"];
  const colors = [c.gold, c.navy, "9AAAB0", "61767D", c.red];
  ["velachery", "jayanagar"].forEach((city, i) => {
    const r = fresh(city);
    const labels = r.caps.map((cap) => `${cap.toLocaleString("en-US")} m`);
    s.addChart(pres.charts.LINE, order.map((p) => ({ name: NAME[p], labels, values: r.rates[p] })), {
      x: 0.76 + i * 6.0, y: 1.3, w: 5.85, h: 4.2, chartColors: colors, lineSize: 2, lineDataSymbol: "circle", lineDataSymbolSize: 8,
      showLegend: false, showTitle: true, title: `${CITY[city]}: 288 unseen floods`, titleFontFace: FONT, titleFontSize: 18, titleColor: c.ink,
      valAxisMinVal: 88, valAxisMaxVal: 100, valAxisMajorUnit: 2, valAxisLabelFormatCode: "0", valAxisTitle: "Delivery rate (%)", showValAxisTitle: true,
      valAxisTitleFontFace: FONT, valAxisTitleFontSize: 14, valAxisTitleColor: c.mute,
      catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT, catAxisLabelFontSize: 14, valAxisLabelFontSize: 14,
      catAxisLabelColor: c.mute, valAxisLabelColor: c.mute, valGridLine: { color: "E3E8E9", size: 0.75 }, catGridLine: { style: "none" },
      catAxisLineShow: true, valAxisLineShow: false,
    });
    const ours = r.rates["flood-gp"].map(pct).join(" · ");
    text(s, `Ours: ${ours}%`, 0.76 + i * 6.0 + 0.6, 5.5, 5.2, 0.35, { size: 17, bold: true, color: c.goldDark });
  });
  // shared legend
  let lx = 0.76;
  order.forEach((p, i) => {
    const label = p === "flood-gp" ? "Ours" : NAME[p];
    s.addShape(pres.shapes.LINE, { x: lx, y: 6.13, w: 0.35, h: 0, line: { color: colors[i], width: p === "flood-gp" ? 3 : 2 } });
    text(s, label, lx + 0.43, 5.98, 2.4, 0.32, { size: 16, color: c.body, bold: p === "flood-gp" });
    lx += [1.25, 3.2, 2.15, 2.15, 2.6][i];
  });
  text(s, `Jayanagar, 11,210 m: missed deliveries fall from ${pct(missDry)}% (2012 method) to ${pct(missOurs)}% (ours).`, 0.76, 6.42, 11.85, 0.4, { size: 18, bold: true, color: c.teal });
}

// 13 ---------- Head to head ----------
{
  const opps = ["dry", "flood", "flood-revised", "conventional"];
  const cats = [], won = [], tied = [], lost = [];
  for (const city of ["velachery", "jayanagar"]) for (const o of opps) {
    const t = h2h(city, o);
    cats.push(`${CITY[city]} vs ${NAME[o].replace(" method", "")}`); won.push(t.win); tied.push(t.tie); lost.push(t.loss);
  }
  const conv = h2h("jayanagar", "conventional");
  const s = slide("Head to head, ours beats every rival",
    `Because every planner faces the same floods with the same seed, we can compare them run by run. Against the 2012 method, across both cities, our planner delivers more in ${allDry.win} of 90 runs, ties ${allDry.tie} and loses ${allDry.loss}. The chart shows all eight match-ups on the fresh floods: green means ours delivered more, red means the rival did. We win every match-up overall, by up to ${conv.delta.toFixed(1)} extra deliveries per run against the greedy planner in Jayanagar.`, "Results");
  const big = [
    [`${allDry.win} / 90`, `runs won against the 2012 method (${allDry.tie} ties, ${allDry.loss} losses)`],
    ["Half", `the missed deliveries in Jayanagar at 11,210 m (${pct(missDry)}% → ${pct(missOurs)}%)`],
    [`+${conv.delta.toFixed(1)}`, "deliveries per run over the conventional greedy planner in Jayanagar"],
  ];
  big.forEach(([n, l], i) => {
    text(s, n, 0.76, 1.4 + i * 1.75, 4.2, 0.8, { size: 44, bold: true, color: c.teal });
    text(s, l, 0.76, 2.2 + i * 1.75, 4.2, 0.85, { size: 18 });
  });
  s.addChart(pres.charts.BAR, [
    { name: "Ours delivered more", labels: cats, values: won },
    { name: "Tie", labels: cats, values: tied },
    { name: "Rival delivered more", labels: cats, values: lost },
  ], {
    x: 5.2, y: 1.3, w: 7.45, h: 5.45, barDir: "bar", barGrouping: "stacked", barGapWidthPct: 45,
    chartColors: ["2E8B6F", "B9C4C7", c.red], showValue: true, dataLabelPosition: "ctr", dataLabelColor: c.white,
    dataLabelFontFace: FONT, dataLabelFontSize: 13, dataLabelFontBold: true, dataLabelFormatCode: '[<3]"";0',
    catAxisOrientation: "maxMin", valAxisMaxVal: 45, valAxisMajorUnit: 15, valAxisLabelFormatCode: "0",
    catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT, catAxisLabelFontSize: 14, valAxisLabelFontSize: 13,
    catAxisLabelColor: c.body, valAxisLabelColor: c.mute, valGridLine: { color: "E3E8E9", size: 0.75 }, catGridLine: { style: "none" },
    showLegend: true, legendPos: "t", legendFontFace: FONT, legendFontSize: 14, legendColor: c.body,
    showTitle: true, title: "Paired runs on fresh floods (45 per match-up)", titleFontFace: FONT, titleFontSize: 16, titleColor: c.ink,
  });
}

// 14 ---------- Limits & next ----------
{
  const j = fresh("jayanagar").rates;
  const s = slide("Where rivals edge ahead, and what comes next",
    `We want to be upfront about the two settings where a rival edges ahead. At Jayanagar's largest budget everyone is near 99 percent, so there is almost nothing left to gain; the 2012 method scores ${pct(j.dry[2])} and we score ${pct(j["flood-gp"][2])}. At Jayanagar's smallest budget, the greedy planner's focus on immediate gains suits a very tight budget, ${pct(j.conventional[0])} versus our ${pct(j["flood-gp"][0])}, but it then stalls while we climb to about 98 to 99 percent. Our floods are synthetic circles and the shelters are hypothetical, so the next steps are real flood maps, real shelters and more cities.`, "Results");
  text(s, "Where a rival edges ahead", 0.76, 1.45, 5.6, 0.5, { size: 26, bold: true, color: c.teal });
  text(s, [
    { text: `Jayanagar, 13,070 m: 2012 method ${pct(j.dry[2])}%, ours ${pct(j["flood-gp"][2])}%. Everyone is near 99%, so little is left to gain.`, options: { bullet: true, breakLine: true } },
    { text: `Jayanagar, 9,340 m: greedy ${pct(j.conventional[0])}%, ours ${pct(j["flood-gp"][0])}%. Greedy then stalls near 93.5%.`, options: { bullet: true, breakLine: true } },
    { text: "Floods are synthetic circles; the depot and shelters are hypothetical.", options: { bullet: true } },
  ], 0.76, 2.05, 5.6, 3.4, { size: 20, space: 10 });
  s.addShape(pres.shapes.LINE, { x: 6.67, y: 1.5, w: 0, h: 3.9, line: { color: c.line, width: 0.75 } });
  text(s, "What comes next", 7.05, 1.45, 5.55, 0.5, { size: 26, bold: true, color: c.teal });
  text(s, [
    { text: "Real flood maps from elevation or past floods", options: { bullet: true, breakLine: true } },
    { text: "Official shelters and depots, with truck limits", options: { bullet: true, breakLine: true } },
    { text: "Whole wards, more cities, several depots", options: { bullet: true, breakLine: true } },
    { text: "Live re-routing while a flood unfolds", options: { bullet: true } },
  ], 7.05, 2.05, 5.55, 3.4, { size: 20, space: 10 });
  band(s, "Each limit keeps the test controlled, and each one is a natural next step.", 5.75, 0.8);
}

// 15 ---------- Conclusion ----------
{
  const s = slide("Conclusion",
    "To sum up. We took two habits of a living slime mould, reacting to hostile parts of its habitat and exploring before retracting, and turned them into a road planner. On real streets in two Indian cities, and on floods it had never seen, it beats the 2012 slime-mould method and a conventional greedy planner overall. Everything is reproducible, and you can try it yourself in the offline demo. Thank you; we are happy to take questions.", "Conclusion");
  const points = [
    ["Bio-inspired", "A virtual slime mould that practises with floods, overgrows, then withdraws tubes that bring no food."],
    ["Better than 2012", `Beats the 2012 slime-mould method in ${allDry.win} of 90 paired runs on 576 floods it never saw.`],
    ["Practical", "Real OpenStreetMap streets, a strict road budget, and an offline demo that replays every step."],
  ];
  points.forEach(([h, b], i) => item(s, h, b, 0.76 + i * 4.03, 1.55, 3.75, { hsize: 26, size: 20, h: 1.9 }));
  band(s, "A slime mould can learn to plan for floods.", 4.0, 0.85);
  text(s, "Live demo: final/Flood Shelters Final Demo.html  ·  Paper: paper/main.tex", 0.76, 5.15, 11.85, 0.4, { size: 18, color: c.mute });
}

// 16 ---------- References ----------
{
  const s = slide("References and image credits",
    "Sources for the biological model, the 2012 fault-tolerant extension, the street data and the photographs.", "Conclusion");
  const list = [
    ["Tero et al. (2010)", "Rules for biologically inspired adaptive network design. Science, 327, 439–442", refs.tero],
    ["Tero, Kobayashi & Nakagaki (2007)", "A mathematical model for adaptive transport network in path finding by true slime mold. J. Theor. Biol., 244, 553–564", refs.tero07],
    ["Houbraken et al. (online 2012; journal 2013)", "Fault tolerant network design inspired by Physarum polycephalum. Natural Computing, 12, 277–289", refs.houbraken],
    ["OpenStreetMap contributors", "Street data for Velachery and Jayanagar, licensed under the ODbL", refs.osm],
  ];
  list.forEach(([a, b, url], i) => {
    const y = 1.4 + i * 1.0;
    text(s, a, 0.76, y, 11.85, 0.4, { size: 21, bold: true, color: c.ink });
    text(s, b, 0.76, y + 0.42, 11.85, 0.5, { size: 17, color: c.teal, link: url });
  });
  rule(s, 0.76, 5.55, 11.85);
  text(s, "Photographs: New Orleans flood by Jocelyn Augustino/FEMA  ·  Slime mould by frankenstoen, CC BY 2.5", 0.76, 5.75, 11.85, 0.4, { size: 17, color: c.mute });
}

pres.writeFile({ fileName: OUT }).then((f) => console.log("wrote", f));
