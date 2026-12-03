import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const buildDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceDir = path.dirname(buildDir);
const skillDir = "C:/Users/PRAJWAL V JOIS/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations";
const runtimeDir = "C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies";
const { finalizePresentation } = await import(pathToFileURL(path.join(skillDir, "container_tools/artifact_tool_utils.mjs")).href);
const [logo, map, flood, slime] = await Promise.all(
  ["rv-logo.png", "flood-map.png", "cover.jpg", "physarum.jpg"]
    .map(filename => fs.readFile(path.join(buildDir, filename)))
);

const source = path.join(workspaceDir,"presentation","Keeping Flood Shelters Supplied - Revised.pptx");
const ppt = await PresentationFile.importPptx(await FileBlob.load(source));
if (ppt.slides.items.length !== 11) throw new Error("Unexpected slide count in source");
ppt.slides.delete(Array.from({length:10},(_,i)=>i+1));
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

const navy = "#264D68", ochre = "#8B5A26", water = "#D5EAF3";
function pathShape(s,name,points,color,width,fill="none",closed=false){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);
  const commands=points.map(([a,b],i)=>({[i?"lineTo":"moveTo"]:{x:a-x,y:b-y}}));
  if(closed)commands.push({close:{}});
  s.shapes.add({name,geometry:"custom",position:{left:x,top:y,width:w,height:h},fill,
    line:width?{fill:color,width,style:"solid"}:noLine,customPaths:[{width:w,height:h,commands}]});
}
function routeMap(s,x,y,{flooded=false,detour=false}={}){
  const w=548,h=291;
  box(s,"Illustrative street map",x,y,w,h,"#F7F8F6");
  const pts=coords=>coords.map(([a,b])=>[x+a,y+b]);
  const line=(name,coords,color,width)=>pathShape(s,name,pts(coords),color,width);
  const label=(value,a,b,l,clr=c.ink,bold=true)=>text(s,value,x+a,y+b,l,27,{size:19,bold,color:clr,align:"center"});
  const origin=[52,153],dest=[494,153];
  if(flooded)pathShape(s,"Extent of one flood",pts([[198,45],[296,31],[355,47],[368,101],[345,181],[291,190],[205,171],[183,121]]),"",0,water,true);
  const other=[[origin,[112,237],[391,237],dest]];
  other.forEach((p,i)=>line("Other existing street",p,"#D1D9D6",3));
  line("Backup route", [origin,[139,101],[397,101],dest],ochre,6);
  line("Main route",[origin,dest],navy,6);
  if(detour)line("Selected outer detour",other[0],c.teal,7);
  for(const [a,b] of [origin,dest]){
    s.shapes.add({name:"Route endpoint",geometry:"ellipse",position:{left:x+a-7,top:y+b-7,width:14,height:14},fill:c.ink,line:{fill:"#FFFFFF",width:1}});
  }
  label("Depot",5,162,73);label("Shelter",460,162,82);
  label("Main route",78,158,120,navy);
  label("Backup route",96,72,135,ochre);
  if(flooded){
    label("Flood zone",204,46,130,"#225677");
    for (const b of [101,153]){
      for(const d of [-1,1])line("Road closed by flood",[[272-8,b-d*8],[272+8,b+d*8]],c.red,4);
    }
  }
  if(detour) label("Detour outside the flood zone",114,247,346,c.teal);
  else label("Road outside the relief plan",114,247,346,c.mute,false);
}
function item(s,title,body,x,y,w){
  text(s,title,x,y,w,44,{size:30,bold:true,color:c.teal});
  text(s,body,x,y+47,w,100,{size:26});
}
function band(s,body,y=549){
  box(s,"Conclusion background",73,y,1138,77,c.soft);
  text(s,body,93,y+17,1098,50,{size:26,bold:true,color:c.teal});
}
{
  const s=slide("One flood can close the main route and its backup",
    "Follow the blue road from the depot to the shelter. The brown road looks like a separate way to deliver supplies. Both pass through the middle of the same low-lying area. In the right panel, each red cross marks a different road closure caused by the same flood. The thin grey roads are other existing streets outside the current relief plan. The same map returns when we show how the model can select the outer detour.");
  text(s,"A relief truck has two planned routes from the supply depot to a shelter. Both cross the same low-lying neighborhood.",73,137,1130,72,{size:29});
  text(s,"Before the flood",73,235,548,38,{size:30,bold:true,color:c.ink});
  text(s,"When the neighborhood floods",665,235,548,38,{size:30,bold:true,color:c.ink});
  routeMap(s,73,282);routeMap(s,665,282,{flooded:true});
  text(s,"Each red cross marks a road closure. The truck loses both planned ways into the shelter.",73,598,1130,48,{size:26,bold:true,color:c.teal});
}
{
  const s=slide("Problem statement",
    "We are planning the delivery of food, water and medicine from a depot after flooding. Crews must decide in advance which existing routes to include in a relief plan. The road-length limit represents the resources available to check and prepare those roads. A road shared by two routes counts once. For testing, the simulated flood closes every affected road even if crews selected it for preparation.");
  text(s,"Which backup roads should a relief team prepare before a flood so that supplies can still reach its shelters?",73,156,1114,141,{size:44,bold:true,color:c.ink});
  rule(s,73,335,1139);
  item(s,"Why a second route can fail","A backup may take different streets and still cross the same flood zone. One event can then cut off both delivery routes.",73,383,530);
  item(s,"Why the choice matters","Crews can check and prepare only a limited length of road. They have to decide which detours are worth including.",665,383,530);
}
{
  const s=slide("Project objectives",
    "The project has a concrete output, a planning method and a test. Prepare means select for advance inspection and delivery planning. A selected road still closes if the simulated flood reaches it. The proposed district study uses a hypothetical depot and eight shelters. We test with flood scenarios held out from planning.");
  const rows=[
    ["Map the delivery routes","Use one district’s existing streets to connect a hypothetical supply depot to eight shelters. Mark the normal delivery route to each shelter."],
    ["Choose backup roads","Use the slime mold model to select detours when groups of nearby roads flood together. Keep the total length of the chosen roads within a fixed budget."],
    ["Test shelter access","Apply new simulated floods to each plan. Count how often the depot can still reach each shelter and measure the length of the surviving routes."]
  ];
  rows.forEach(([heading,body],i)=>{
    const y=148+i*157;
    text(s,heading,73,y+9,315,88,{size:31,bold:true,color:c.teal});
    text(s,body,397,y+9,796,100,{size:28});
    if(i<2)rule(s,73,y+127,1139);
  });
}
{
  const s=slide("Why a slime mold inspired our road planner",
    "Tero and colleagues placed food at sites representing cities in the Tokyo region. The living organism connected these sites. Their model captures the feedback between flow and tube strength. In our project the organism supplies the idea, and the entire road-planning experiment runs in software. Paper: "+refs.tero+". Photograph: "+refs.slime);
  img(s,slime,"image/jpeg","Branching yellow tubes of Physarum polycephalum on bark",73,155,494,370);
  note(s,"Physarum polycephalum on bark",73,535,494);
  note(s,"Photograph by frankenstoen, CC BY 2.5",73,560,494);
  item(s,"What the researchers saw","In Tero’s experiment, slime mold grew tubes between food sites arranged like cities around Tokyo.",615,147,575);
  item(s,"How the tubes change","Fluid carries nutrients through the tubes. Tubes that carry more flow thicken, while little-used tubes shrink.",615,309,575);
  item(s,"What we borrow","We treat roads as virtual tubes. Roads that repeatedly carry simulated deliveries earn higher scores.",615,476,575);
}
{
  const s=slide("What the 2012 paper did",
    "Houbraken et al. studied general fault-tolerant network design, including telecommunications. Their stimulation rule boosts reinforcement of connections bypassing a junction that carries an excessive share of flow. Their migration rule moves intermediate design points to improve the layout. They evaluated the ability of completed networks to stay connected after single and double link failures. Online publication: 28 August 2012. Journal issue: 2013. "+refs.houbraken);
  text(s,"Houbraken and colleagues asked how a network could stay connected if one or two links failed.",73,143,1110,90,{size:34,bold:true,color:c.ink});
  item(s,"Encourage a bypass","When too much simulated flow passed through one junction, the model gave extra weight to paths that went around it.",73,278,523);
  rule(s,632,274,1,170);
  item(s,"Adjust the layout","The model could also move intermediate junctions while designing a new network, such as a telecommunications network.",667,278,522);
  band(s,"They tested whether the finished network stayed connected after one or two links broke.",510);
  note(s,"Houbraken et al., published online in 2012 and in the 2013 journal volume.",73,607,1135);
}
{
  const s=slide("What our project adds to the 2012 model",
    "Use the junction rule on existing streets. Junctions stay where they are on the map. During selected planning rounds a synthetic flood simultaneously closes several nearby streets. Simulated depot-to-shelter flow can use a surviving detour. Its score can increase and carry over after roads reopen. The final plan starts from shortest delivery routes and adds complete bypasses using the scores within a road-length cap.");
  text(s,"We keep the paper’s rule for encouraging bypasses and apply it to existing streets. We then introduce floods while the model is choosing roads.",73,135,1135,91,{size:30});
  routeMap(s,73,260,{flooded:true,detour:true});
  note(s,"Same depot, shelter and flooded neighborhood as before.",73,568,551,55);
  const list=[
    ["Close several roads together","One simulated flood blocks both crossings."],
    ["Let flow take the open detour","The longer road around the flood carries simulated deliveries and gains strength."],
    ["Use that experience to pick roads","After the flood recedes, the detour keeps its higher score. It can earn a place in the plan if the budget allows."]
  ];
  list.forEach(([a,b],i)=>{const y=244+i*130;
    text(s,a,676,y,528,40,{size:27,bold:true,color:c.teal});text(s,b,676,y+42,525,90,{size:24});
  });
}
{
  const s=slide("Three planners face the same road budget",
    "The conventional planner looks at shelter access gained per unit of extra length in practice floods. Both slime mold variants use our fixed-street adaptation of the published junction stimulation rule. Comparing them isolates the effect of simulated closures during growth. All three have the same base network, candidate streets and length cap. They face the same flood cases in evaluation.");
  text(s,"Every planner starts with the same main routes. Each chooses which backup roads to add within the same total length limit.",73,145,1133,90,{size:29});
  table(s,[["Planner","How it chooses a backup"],
    ["Conventional planner","Tests detours in practice floods and picks the ones that reconnect the most shelters per extra kilometer."],
    ["2012 rule on existing streets","Gives extra weight to paths around a busy junction. All roads stay open while the model learns."],
    ["Our flood-aware version","Uses the same junction rule. During some rounds, one flood closes nearby streets together and flow can strengthen an outer detour."]
  ],263,[363,771],[59,98,98,112]);
}
{
  const s=slide("How the demo will show whether a backup helps",
    "The planned demo uses one district, one hypothetical depot and eight shelters. Overlay a test flood that none of the planners used to pick its roads. Select a shelter and switch plans to trace the surviving route to the same shelter under the same closure. If the full map still has a route and the selected plan does not, record one avoidable cutoff. Also record actual selected road length and travel distance.");
  item(s,"On screen","Select a shelter and apply a simulated flood. Switch between plans to see which roads close and whether a truck still has a route from the depot.",73,163,526);
  item(s,"Across many floods","Count one avoidable cutoff each time a plan loses access to a shelter that a truck could still reach using other open streets on the full map.",660,163,536);
  rule(s,73,403,1138);
  text(s,"For example",73,441,230,41,{size:29,bold:true,color:c.teal});
  text(s,"If the outer detour is open and the plan includes it, the truck can reach the shelter. A plan that includes only the two flooded crossings records one avoidable cutoff.",319,440,873,120,{size:28});
}
{
  const s=slide("What the small pilot tells us so far",
    "Results from node feasibility.cjs --junction on the default practice/test split, with 166 practice floods and 167 test floods on the stylized Sioux Falls network. The conventional planner and the dry junction-rule model tied at each cap. All methods used the same actual lengths: 63, 72 and 88 units. The flood-aware model had 14 avoidable cutoffs in four of five high-budget training runs and 20 in one. Each cutoff counts one shelter in one flood. This table describes one split. The real-district experiment is future work.");
  text(s,"On a test map with 24 junctions and 38 roads, we applied 167 simulated floods to eight shelters. The table counts avoidable shelter cutoffs. Fewer is better.",73,139,1133,91,{size:27});
  table(s,[["Road budget¹","Conventional","2012 rule on streets","Our flood-aware version"],
    ["Low","85","85","85"],
    ["Medium","32","32","32"],
    ["High","20","20","14 in four runs, 20 in one"]
  ],248,[215,215,320,383],[64,61,61,64]);
  note(s,"¹ The plans used 63, 72 and 88 road-length units, respectively. Each method faced the same test floods.",73,512,1140,49);
  band(s,"Flood practice helped in some high-budget runs. Testing on a real district is the next step.",569);
}
{
  const s=slide("References and image credits",
    "Sources for the biological model, the junction-stimulation and migration extensions, and the photographs. The district study will use OpenStreetMap data with attribution to its contributors. "+refs.osm);
  const refsList=[
    ["Tero et al. (2010)","Rules for Biologically Inspired Adaptive Network Design","Science, 327, 439–442. DOI 10.1126/science.1177894",refs.tero,146],
    ["Houbraken et al. (online 2012, journal issue 2013)","Fault Tolerant Network Design Inspired by Physarum polycephalum","Natural Computing, 12, 277–289. DOI 10.1007/s11047-012-9344-7",refs.houbraken,289]
  ];
  for(const [a,b,d,url,y] of refsList){
    text(s,a,74,y,1100,37,{size:29,bold:true,color:c.ink});text(s,b,74,y+38,1100,35,{size:26,italic:true});
    text(s,d,74,y+75,1100,35,{size:21,color:c.teal,link:url});
  }
  rule(s,73,429,1137);
  text(s,"Photographs",74,455,1100,34,{size:25,bold:true,color:c.ink});
  text(s,"New Orleans flood photograph by Jocelyn Augustino / FEMA",74,499,1100,32,{size:22,color:c.teal,link:refs.flood});
  text(s,"Slime mold photograph by frankenstoen, CC BY 2.5",74,540,1100,32,{size:22,color:c.teal,link:refs.slime});
}
const candidatePath=path.join(buildDir,"project-update.pptx");
const finalPath=path.join(workspaceDir,"presentation","Keeping Flood Shelters Supplied - Project Proposal.pptx");
await (await PresentationFile.exportPptx(ppt)).save(candidatePath);
const previews=path.join(buildDir,"proposal-previews");
await fs.mkdir(previews,{recursive:true});
for(const [i,s] of ppt.slides.items.entries()){
  const result=await ppt.export({slide:s,format:"png",scale:1});
  await fs.writeFile(path.join(previews,`slide-${String(i+1).padStart(2,"0")}.png`),Buffer.from(await result.arrayBuffer()));
}
await finalizePresentation({
  workspaceDir,candidatePath,finalPath,
  pythonExecutable:path.join(runtimeDir,"python/python.exe"),
  integrityValidatorPath:path.join(skillDir,"container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath:path.join(skillDir,"container_tools/inspect_presentation_layout_geometry.py"),
  explicitTotalSlideCount:11,requiredNativeTableOwnerSlides:[8,10],requiredNativeChartOwnerSlides:[],
  layoutArgs:["--expected-slide-size-emu","12192000,6858000","--validate-heading-fit","--require-native-table-slide","8","--require-native-table-slide","10"],
  fontPolicy:{basis:"user_request",families:[font]},verifyArtifactToolImport:true,
  receiptPath:path.join(buildDir,"validation-proposal.json")
});

