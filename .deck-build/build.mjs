import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const buildDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceDir = path.dirname(buildDir);
const skillDir = "C:/Users/PRAJWAL V JOIS/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations";
const runtimeDir = "C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies";
const { finalizePresentation } = await import(pathToFileURL(path.join(skillDir, "container_tools/artifact_tool_utils.mjs")).href);
const [logo, map, flood, slime] = await Promise.all(
  ["rv-logo.png", "flood-map.png", "cover.jpg", "physarum.jpg"]
    .map(filename => fs.readFile(path.join(buildDir, filename)))
);

const ppt = Presentation.create({slideSize:{width:1280,height:720}});
const font = "Times New Roman";
ppt.theme.defaultFont = font;
const c = {
  bg:"#FFFFFF", ink:"#172B32", teal:"#1C5757", body:"#30434A", mute:"#52666D",
  line:"#CCD8D9", soft:"#EEF4F3", pale:"#F5F8F7", flood:"#557B98", red:"#9B3835",
};
const refs = {
  tero:"https://doi.org/10.1126/science.1177894",
  houbraken:"https://doi.org/10.1007/s11047-012-9344-7",
  slime:"https://commons.wikimedia.org/wiki/File:Physarum_polycephalum_plasmodium.jpg",
  license:"https://creativecommons.org/licenses/by/2.5/",
  flood:"https://commons.wikimedia.org/wiki/File:FEMA_-_15012_-_Photograph_by_Jocelyn_Augustino_taken_on_08-30-2005_in_Louisiana.jpg",
  osm:"https://www.openstreetmap.org/copyright",
};

const noLine = {fill:"none",width:0};
function box(slide, name, x, y, w, h, fill) {
  return slide.shapes.add({name,geometry:"rect",position:{left:x,top:y,width:w,height:h},fill,line:noLine});
}
function text(slide, value, x, y, w, h, o = {}) {
  const shape = slide.shapes.add({
    name:o.name ?? value.split("\n")[0].slice(0,65), geometry:"textbox",
    position:{left:x,top:y,width:w,height:h},fill:"none",line:noLine
  });
  shape.text = value;
  shape.text.style = {
    typeface:font,fontSize:o.size??28,color:o.color??c.body,bold:o.bold??false,
    italic:o.italic??false,alignment:o.align??"left",verticalAlignment:o.vertical??"top",
    wrap:o.wrap??"square",autoFit:"none",insets:0
  };
  if(o.link) shape.text.get(value).link={uri:o.link,isExternal:true};
  return shape;
}
function img(slide, blob, type, alt, x,y,w,h,fit="contain") {
  slide.images.add({blob,contentType:type,alt,fit,position:{left:x,top:y,width:w,height:h}});
}
function rule(slide,x,y,w,h=1,fill=c.line) {
  box(slide,"Divider",x,y,w,h,fill);
}
function slide(title, notes) {
  const s = ppt.slides.add();
  s.background.fill = c.bg;
  img(s,logo,"image/png","RV Institutions college logo",42,25,65,65);
  if (title) text(s,title,132,33,1086,57,{size:43,bold:true,color:c.ink});
  rule(s,64,108,1152);
  const page = ppt.slides.items.length;
  rule(s,64,663,1152);
  text(s,String(page).padStart(2,"0"),1164,674,51,22,{size:16,color:c.mute,align:"right"});
  s.speakerNotes.text = notes;
  return s;
}
function note(slide,value,x,y,w,h=32) {
  return text(slide,value,x,y,w,h,{size:19,color:c.mute});
}
function section(slide,title,body,x,y,w,h=100) {
  text(slide,title,x,y,w,39,{size:31,bold:true,color:c.teal});
  return text(slide,body,x,y+47,w,h,{size:27});
}
function mapPanel(slide) {
  const x=535, y=170, w=682, h=454.67;
  text(slide,"Supply depot",x,139,190,25,{size:20,bold:true,color:c.ink});
  text(slide,"Shelter",x+w-158,139,158,25,{size:20,bold:true,color:c.ink,align:"right"});
  img(slide,map,"image/png","Illustrative map with two roads closed by the same flood and an open detour below it",x,y,w,h);
  text(slide,"Flood zone",x+8,629,139,24,{size:18,color:c.flood});
  text(slide,"×  Closed routes",x+161,629,207,24,{size:18,color:c.red});
  text(slide,"Open detour",x+401,629,175,24,{size:18,color:c.teal});
  text(slide,"Schematic",x+573,629,109,24,{size:18,color:c.mute,align:"right"});
}
function table(slide, rows, top, widths, heights) {
  const rowCount=rows.length, columnCount=widths.length;
  const t=slide.tables.add({
    rows:rowCount,columns:columnCount,left:72,top,
    width:widths.reduce((a,b)=>a+b,0),height:heights.reduce((a,b)=>a+b,0),
    columnWidths:widths,values:rows
  });
  t.styleOptions={headerRow:false,firstColumn:false,bandedRows:false,bandedColumns:false};
  t.borders.assign({style:"solid",fill:c.line,width:1});
  rows.forEach((row,r)=>{
    t.rows[r].height=heights[r];
    const range = t.cells.block({row:r,column:0,rowCount:1,columnCount});
    range.assign({
      fill:r===0?c.teal:r%2?c.pale:c.bg,
      margins:{left:19,right:17,top:9,bottom:9},
      anchor:"center",
      textStyle:{typeface:font,fontSize:r===0?26:25,color:r===0?c.bg:c.ink,bold:r===0}
    });
    if(r>0) t.cells.block({row:r,column:0,rowCount:1,columnCount:1}).textStyle.bold=true;
  });
  return t;
}
function stages(slide, items, top, widths) {
  let x=72;
  const gap=39;
  items.forEach(([head,body],i)=>{
    const w=widths[i];
    rule(slide,x,top,w,3,c.teal);
    text(slide,String(i+1).padStart(2,"0"),x,top+23,w,38,{size:24,bold:true,color:c.teal});
    text(slide,head,x,top+73,w,51,{size:31,bold:true,color:c.ink});
    text(slide,body,x,top+136,w,145,{size:25});
    x+=w+gap;
  });
}

{
  const s=slide("",`Open by asking how crews can keep a shelter supplied when an entire neighborhood floods. The cover shows an aerial photograph from New Orleans, Louisiana, after Hurricane Katrina in 2005. Photograph by Jocelyn Augustino/FEMA. This photograph sets the context for the problem. Our study will use a separate district and simulated flood zones. Photograph source: ${refs.flood}`);
  img(s,flood,"image/jpeg","Aerial photograph of a flooded New Orleans neighborhood after Hurricane Katrina",647,151,568,404,"cover");
  text(s,"Keeping Flood\nShelters Supplied",72,193,545,155,{size:63,bold:true,color:c.ink});
  text(s,"Planning backup roads for relief deliveries\nwith a model inspired by slime mold",74,368,548,93,{size:29,color:c.teal});
  text(s,"Biomimetic Engineering Project",74,520,528,32,{size:22,color:c.mute});
  note(s,"New Orleans, 2005  ·  Jocelyn Augustino/FEMA",648,565,567);
}

{
  const s=slide("One flood can block both routes to a shelter",
    "A truck is carrying food, water, and medicine from a supply depot to a shelter. Its main route and backup both cross the same low-lying neighborhood. One flood can close both. The longer route shown in teal goes around the area. This fictional map will return when we explain how the software chooses a backup.");
  mapPanel(s);
  text(s,"A truck brings food, water, and medicine from a supply depot to people staying at a flood shelter.",72,186,411,151,{size:30});
  text(s,"Its main route and backup cross the same low-lying area. A flood can block both. A longer road around the area gives the truck another way in.",72,345,407,221,{size:28,color:c.ink});
}

{
  const s=slide("Problem statement and objectives",
    "The team has to make this decision before a flood. If the main route and its backup both pass through one low-lying area, a single flood can close them together and leave a shelter waiting for supplies. Crews have limited time and resources to inspect and prepare roads. We model that limit as a maximum number of kilometers. A road shared by multiple routes counts once. The project will produce a plan using existing streets and test how many shelters the depot can still reach after several nearby roads close.");
  section(s,"Problem statement","When the main route and its backup cross the same flooded area, a shelter can lose both ways to receive supplies.\n\nCrews have limited time and resources to inspect and prepare alternative routes in advance.",73,159,525,255);
  rule(s,632,161,1,292);
  section(s,"Project objective","Choose which existing roads to prepare so trucks can still deliver supplies to as many shelters as possible after a flood.\n\nThe plan must fit within a set number of road kilometers.",671,159,535,255);
  box(s,"Planning example background",73,474,1139,114,c.soft);
  text(s,"A longer road may be worth preparing if it gives trucks a way around the flood.",96,510,1090,52,{size:30,bold:true,color:c.teal});
}

{
  const s=slide("The slime mold experiment that inspired us",`Researchers placed food at 36 locations representing cities around Tokyo. Slime mold spread from Tokyo and linked those food sites with tubes. In some trials, the researchers used light to steer growth away from places representing water and higher terrain. The tube networks had similar lengths and average travel distances to the railway. The railway stayed connected more often after a link broke. The chart uses rounded averages for slime mold. Paper: ${refs.tero}. Photograph of Physarum growing on bark by frankenstoen, CC BY 2.5: ${refs.slime}. License: ${refs.license}`);
  img(s,slime,"image/jpeg","Physarum polycephalum forming branching tubes on bark",73,150,505,379,"contain");
  const species=note(s,"Physarum polycephalum on bark",73,539,498);
  species.text.get("Physarum polycephalum").italic=true;
  note(s,"Photograph by frankenstoen, CC BY 2.5",73,566,498);
  text(s,"Researchers placed food at points representing cities around Tokyo. The slime mold linked the food sites with tubes. Its network was similar to the railway in total length and average travel distance.",623,142,592,147,{size:25});
  const chartFont={typeface:font,fill:c.ink,fontSize:18};
  s.charts.add("bar",{
    position:{left:619,top:291,width:594,height:301},title:"How often did one broken link split the network?",titlePlacement:"aboveChart",
    titleTextStyle:{...chartFont,bold:true,fontSize:20},
    categories:["Tokyo rail","Terrain-guided\nslime mold","Unconstrained\nslime mold"],
    series:[{name:"Share of single-link failures",values:[0.04,0.14,0.20],valuesFormatCode:"0%",fill:c.teal,
      points:[{idx:0,fill:"#587078"},{idx:1,fill:"#3D7775"},{idx:2,fill:"#1C5757"}]}],
    barOptions:{direction:"column",grouping:"clustered",gapWidth:68},
    xAxis:{textStyle:chartFont,line:{style:"solid",fill:c.line,width:1}},
    yAxis:{min:0,max:.25,majorUnit:.05,numberFormatCode:"0%",textStyle:chartFont,majorGridlines:{style:"solid",fill:c.line,width:1}},
    hasLegend:false,chartFill:c.bg,plotAreaFill:c.bg,
    dataLabels:{showValue:true,position:"outEnd",numberFormatCode:"0%",numberFormatSourceLinked:false,textStyle:{...chartFont,bold:true}}
  });
  note(s,"The railway stayed connected more often. Tero et al. (2010)",623,612,592);
}

{
  const s=slide("How slime mold strengthens its tubes",
    `Fluid moves through the organism's tubes. In this mathematical model the flow through a tube supplies the signal for its next conductivity update. Stronger conductivity lets more fluid flow through the connection for the same pressure difference and length. Unused tubes decay. The feedback produces a smaller set of connections over many rounds. Source: ${refs.tero}`);
  text(s,"Fluid carries nutrients through the slime mold’s tubes. Tero’s model uses a simple rule to describe how that flow changes the tubes over time.",73,149,1050,87,{size:29});
  const cols=[{x:73,w:335},{x:466,w:331},{x:858,w:352}];
  const strong=["More fluid flows","The tube thickens","Fluid flows more easily"];
  const weak=["Little fluid flows","The tube thins","The tube may disappear"];
  box(s,"Reinforcement diagram",72,274,1141,82,c.soft);
  box(s,"Decay diagram",72,375,1141,82,c.pale);
  cols.forEach(({x,w},i)=>{
    text(s,strong[i],x+12,298,w-15,42,{size:28,bold:true,color:c.teal,align:"center"});
    text(s,weak[i],x+12,400,w-15,42,{size:28,color:c.ink,align:"center"});
  });
  for(const x of [409,802]){
    text(s,"→",x,296,52,41,{size:31,color:c.teal,align:"center"});
    text(s,"→",x,398,52,41,{size:31,color:c.mute,align:"center"});
  }
  text(s,"Over time, the amount of flow helps determine which tubes stay in the network.",74,521,1100,65,{size:29,bold:true,color:c.ink});
}

{
  const s=slide("How the slime mold’s rule applies to roads",
    "Treat each existing road as a virtual tube. The software sends simulated supply flow from a depot to the shelters. Roads that carry that flow repeatedly receive a higher score and become more likely to be part of the relief plan. The team can use the resulting list of roads to decide where to concentrate preparation.");
  table(s,[
    ["In the slime mold model","In our flood-relief planner"],
    ["Tubes connect food sites","Roads connect the relief depot to the shelters"],
    ["Fluid flows through the tubes","The software simulates supplies moving from the depot toward each shelter"],
    ["Tubes carrying more flow grow stronger","Roads carrying more simulated flow receive a higher score"]
  ],164,[443,692],[58,87,87,87]);
  text(s,"The planner uses those scores to choose which roads the relief team should prepare.",73,551,1115,65,{size:28,bold:true,color:c.teal});
}

{
  const s=slide("How the model finds a way around the flood",`Houbraken et al. used the Physarum model to encourage alternatives when too much flow passed through one junction. Our extension simulates a flood blocking nearby roads at the same time. With those roads closed, simulated supplies can use a detour that stays outside the flooded area. The software remembers which roads carried that flow when the temporarily closed roads reopen. Source: ${refs.houbraken}.`);
  mapPanel(s);
  const steps=[
    ["1","Close roads in the flood zone","During planning, a simulated flood blocks several nearby streets."],
    ["2","Send supplies along open roads","If a detour exists, it can carry the simulated flow."],
    ["3","Reopen the roads","A detour that carried flow is now more likely to be kept in the plan."]
  ];
  steps.forEach(([n,title,body],i)=>{
    const y=168+i*142;
    text(s,n,72,y,39,43,{size:33,bold:true,color:c.teal});
    text(s,title,126,y+2,386,40,{size:25,bold:true,color:c.ink});
    text(s,body,126,y+45,370,80,{size:23});
  });
  note(s,"Adapted from Houbraken et al. (2013).",72,611,421,42);
}

{
  const s=slide("What the interactive demo will show",`We will use the road map of one real district and add a hypothetical depot and eight shelters. Draw a flood zone on the map, then click a shelter to see whether a truck can still reach it using the roads in the plan. The map will show the best available route and the additional distance, or mark the shelter as cut off. Planned street data source: ${refs.osm}.`);
  text(s,"We’ll use real streets from one district and place a fictional supply depot and eight shelters on the map.",73,147,1100,77,{size:29});
  stages(s,[
    ["Draw a flood zone","The map closes streets that cross the flooded area."],
    ["Choose a shelter","Check whether a truck can still reach it from the depot."],
    ["See the result","The map shows the surviving route and the extra distance, or marks the shelter as cut off."]
  ],255,[334,334,388]);
}

{
  const s=slide("Three ways to choose backup roads",
    "All three methods start with the same roads to the shelters and share the same road-length budget for backups. The conventional planner spends the budget on bypasses that reconnect the most shelters per additional kilometer in practice floods. The two Physarum planners differ in whether selected closures occur during growth. This comparison isolates the value of adding temporary flood zones during growth.");
  text(s,"Every plan begins with the same routes. Each planner can add the same number of kilometers of backup roads.",72,143,1128,72,{size:28});
  table(s,[
    ["Planner","How it chooses backup roads"],
    ["Conventional planner","Tests detours in practice floods and picks those that reconnect the most shelters per extra kilometer"],
    ["Standard slime mold model","Uses simulated supply flow to strengthen roads while all roads are open"],
    ["Flood-aware slime mold model","Uses the same reinforcement rule while groups of nearby roads occasionally close"]
  ],228,[418,716],[59,94,88,95]);
}

{
  const s=slide("How we’ll tell which plan works better",
    "Freeze the three plans and apply the same new flood zones to each. Compare actual road length, shelter access and additional travel distance. Count an avoidable cutoff only when a plan cannot reach a shelter that still has a usable route on the full map. The comparison will show whether exposure to simulated closures improves the choices.");
  text(s,"Apply the same new floods to all three plans and count how many shelters a truck can still reach.",73,142,1100,85,{size:31,bold:true,color:c.ink});
  section(s,"Avoidable shelter cutoff","A shelter is unreachable on the prepared roads, but the full street map still has an open route to it. That means the plan missed a useful backup.",73,253,642,160);
  rule(s,737,256,1,176);
  section(s,"Other measures","How many kilometers of road each plan uses and how far trucks must travel on surviving routes.",776,253,412,135);
  box(s,"Research question background",73,491,1139,104,c.soft);
  text(s,"With the same road budget, does simulating floods help trucks reach more shelters?",96,519,1068,58,{size:29,bold:true,color:c.teal});
}

{
  const s=slide("References and image credits",`Papers: ${refs.tero} and ${refs.houbraken}. Cover photograph: ${refs.flood}. Slime mold photograph: ${refs.slime}, CC BY 2.5: ${refs.license}. The flood-route schematic is an AI-generated fictional illustration. College badge supplied by the project team.`);
  const list=[
    ["Tero et al. (2010)","Rules for Biologically Inspired Adaptive Network Design","Science, 327, 439–442  ·  DOI 10.1126/science.1177894",refs.tero,146],
    ["Houbraken et al. (2013)","Fault Tolerant Network Design Inspired by Physarum polycephalum","Natural Computing, 12, 277–289  ·  DOI 10.1007/s11047-012-9344-7",refs.houbraken,287]
  ];
  list.forEach(([author,paper,publication,url,y])=>{
    text(s,author,74,y,1100,37,{size:29,bold:true,color:c.ink});
    text(s,paper,74,y+38,1100,35,{size:26,italic:true});
    text(s,publication,74,y+75,1100,35,{size:21,color:c.teal,link:url});
  });
  rule(s,73,423,1137);
  text(s,"Images",74,447,1100,34,{size:25,bold:true,color:c.ink});
  text(s,"Flood photograph by Jocelyn Augustino/FEMA",74,488,1100,28,{size:21,color:c.teal,link:refs.flood});
  text(s,"Slime mold photograph by frankenstoen, CC BY 2.5",74,523,1100,28,{size:21,color:c.teal,link:refs.slime});
  text(s,"Fictional flood-route schematic, AI-generated",74,558,1100,28,{size:21,color:c.body});
}

const candidatePath=path.join(buildDir,"wording-revision.pptx");
const finalPath=path.join(workspaceDir,"presentation","Keeping Flood Shelters Supplied - Revised.pptx");
await (await PresentationFile.exportPptx(ppt)).save(candidatePath);

const previewsDir=path.join(buildDir,"renders-revised");
await fs.mkdir(previewsDir,{recursive:true});
for (const [i,s] of ppt.slides.items.entries()) {
  const image=await ppt.export({slide:s,format:"png",scale:1});
  await fs.writeFile(path.join(previewsDir,`slide-${String(i+1).padStart(2,"0")}.png`),Buffer.from(await image.arrayBuffer()));
}
if(!process.argv.includes("--preview-only")) {
  const report=await finalizePresentation({
    workspaceDir,candidatePath,finalPath,
    pythonExecutable:path.join(runtimeDir,"python/python.exe"),
    integrityValidatorPath:path.join(skillDir,"container_tools/inspect_presentation_package_integrity.py"),
    layoutValidatorPath:path.join(skillDir,"container_tools/inspect_presentation_layout_geometry.py"),
    explicitTotalSlideCount:11,
    requiredNativeTableOwnerSlides:[6,9],
    requiredNativeChartOwnerSlides:[4],
    materializeLiteralChartWorkbooks:true,
    layoutArgs:["--expected-slide-size-emu","12192000,6858000","--validate-heading-fit","--require-native-table-slide","6","--require-native-table-slide","9"],
    fontPolicy:{basis:"user_request",families:[font]},verifyArtifactToolImport:true,
    receiptPath:path.join(buildDir,"validation-revised.json")
  });
  console.log(report);
}
