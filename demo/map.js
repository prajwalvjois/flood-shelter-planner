"use strict";

function makeMap(study) {
  const locality = study.locality;
  const [originX, originY] = study.coordinates[study.depot];
  const metersPerDegree = Math.PI * 6371008.8 / 180;
  const longitudeScale = locality ? metersPerDegree * Math.cos(originY*Math.PI/180) : 1.95;
  // Use a local metric projection for Velachery and retain the benchmark's schematic proportions.
  const project = ([x, y]) => [(x-originX)*longitudeScale, (originY-y)*(locality ? metersPerDegree : 1)];
  const nodes = study.coordinates.map(project);
  const lines = study.roads.map(({u,v}, i) => locality ? locality.geometry[i].map(project) : [nodes[u], nodes[v]]);
  const network = bounds(lines.flat());

  function bounds(points) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }

  function camera(width, height, points, padding) {
    const [left, top, right, bottom] = points ? bounds(points) : network;
    const networkScale = Math.min((width-2*padding)/(network[2]-network[0]),
      (height-2*padding)/(network[3]-network[1]));
    const scale = Math.min((width-2*padding)/(right-left), (height-2*padding)/(bottom-top), networkScale*4);
    const at = ([x, y]) => [(x-(left+right)/2)*scale+width/2, (y-(top+bottom)/2)*scale+height/2];
    return {at, scale, path: line => "M"+line.map(p => at(p).map(n => n.toFixed(1)).join(",")).join("L")};
  }

  function caseBounds(sink, routes, closed, footprint) {
    const roads = new Set([...routes.flatMap(route => route?.roads ?? []), ...closed]);
    const points = [nodes[study.depot], nodes[sink], ...Array.from(roads, i => lines[i]).flat()];
    if (footprint) {
      const [x,y] = project(footprint.center), r = footprint.radiusM;
      points.push([x-r,y-r], [x+r,y+r]);
    }
    return points;
  }

  function paths(ids, view) {
    return ids.map(i => view.path(lines[i])).join("");
  }

  function path(d, type) {
    return '<path class="' + type + '" d="' + d + '"/>';
  }

  function flood(footprint, view) {
    if (!footprint) return "";
    const [x,y] = view.at(project(footprint.center));
    return '<circle class="map-water" cx="' + x + '" cy="' + y + '" r="' + footprint.radiusM*view.scale + '"/>';
  }

  function closestPoint(line, target) {
    let best, distance = Infinity;
    for (let i=1; i<line.length; i++) {
      const [x,y] = line[i-1], [a,b] = line[i];
      const dx = a-x, dy = b-y;
      const fraction = Math.max(0, Math.min(1, ((target[0]-x)*dx + (target[1]-y)*dy)/(dx*dx+dy*dy || 1)));
      const point = [x+fraction*dx, y+fraction*dy];
      const d = Math.hypot(point[0]-target[0], point[1]-target[1]);
      if (d<distance) { best = point; distance = d; }
    }
    return best;
  }

  function marker(point, label, depot, above, view, width, height) {
    const [x,y] = view.at(point);
    const box = label.length*8+16;
    const left = Math.max(5, Math.min(width-box-5, x-box/2));
    const top = Math.max(5, Math.min(height-29, y+(above ? -38 : 13)));
    const symbol = depot ? '<rect x="-7" y="-7" width="14" height="14" rx="2"/>' : '<circle r="8"/>';
    return '<g class="map-pin '+(depot?"map-depot":"map-shelter")+'" transform="translate('+x+' '+y+')">'+symbol+'</g>'+
      '<g class="map-label" transform="translate('+left+' '+top+')"><rect width="'+box+'" height="24" rx="5"/>'+
      '<text x="'+box/2+'" y="17" text-anchor="middle">'+label+'</text></g>';
  }

  function scaleBar(view, width, height) {
    if (!locality) return "";
    const distance = [1000,500,250,100,50,25,10].find(m => m*view.scale <= width*0.27);
    if (!distance) return "";
    const length = distance*view.scale;
    return '<g class="map-scale" transform="translate(15 '+(height-15)+')"><path d="M0 -4V0H'+length+'V-4"/>'+
      '<text x="0" y="-8">'+distance+' m</text></g>';
  }

  const roadIds = study.roads.map((_, i) => i);
  function draw({width,height,focus,sink,label,shelter,selected=[],closed=[],route,witness,normal,frame,mode,footprint}) {
    const mapHeight = locality ? height-30 : height;
    const full = footprint ? [...caseBounds(sink,[],[],footprint),network.slice(0,2),network.slice(2)] : null;
    const view = camera(width,mapHeight,focus ?? full,width<360 ? 40 : 48);
    const blocked = new Set(closed);
    let art = flood(footprint,view) + path(paths(roadIds,view),"map-street");
    if (frame) {
      const values = mode === "flow" ? frame.flow : frame.after;
      if (values) art += values.map((value,i) => {
        if (value <= 0 || blocked.has(i)) return "";
        return '<path class="map-replay map-'+mode+'" d="'+view.path(lines[i])+
          '" stroke-width="'+(0.7+6*Math.sqrt(value))+'"/>';
      }).join("");
    }
    art += path(paths(selected.filter(i=>!blocked.has(i)),view),"map-prepared");
    if (closed.length) {
      const d = paths(closed,view);
      art += path(d,"map-closure-base") + path(d,"map-closed");
    }
    for (const [trip,type] of [[route,"delivery"],[witness,"witness"]]) {
      if (!trip) continue;
      const d = paths(trip.roads,view);
      art += path(d,"map-route-outline") + path(d,"map-"+type);
    }
    const important = locality ? normal.roads.filter(id=>blocked.has(id)) : closed;
    for (const id of important) {
      const line = lines[id];
      const point = footprint ? closestPoint(line,project(footprint.center)) : line[0].map((n,i)=>(n+line[1][i])/2);
      const [x,y] = view.at(point);
      art += '<g class="map-cross" transform="translate('+x+' '+y+')">'+
        '<circle r="8"/><path d="M-3.5 -3.5L3.5 3.5 M3.5 -3.5L-3.5 3.5"/></g>';
    }
    const depotAbove = nodes[study.depot][1]<=nodes[sink][1];
    art += marker(nodes[study.depot],"Depot",true,depotAbove,view,width,mapHeight);
    art += marker(nodes[sink],shelter,false,!depotAbove,view,width,mapHeight);
    art += scaleBar(view,width,height);
    return '<svg class="map-svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+label+'">'+art+'</svg>';
  }

  function preview({index,route,event}) {
    const overview = event === undefined;
    const width = overview ? 520 : 128, height = overview ? 270 : 76;
    const view = camera(width,height,null,overview ? 20 : 4);
    const [x,y] = view.at(nodes[study.depot]);
    let art = flood(locality?.footprints.test[event],view)+path(paths(roadIds,view),"map-street");
    if (overview) {
      art += path(paths(route.roads,view),"map-delivery");
      art += '<g class="map-pin map-depot" transform="translate('+x+' '+y+')"><rect x="-5" y="-5" width="10" height="10" rx="2"/></g>'+
        '<text x="'+x+'" y="'+(y-11)+'" text-anchor="middle" class="map-picker-depot">Depot</text>';
    } else {
      art += path(paths(study.test[event],view),"map-closed");
    }
    study.shelters.forEach((node,i) => {
      if (!overview && i!==index) return;
      const [x,y] = view.at(nodes[node]);
      const selected = i===index ? " map-shelter" : " map-depot";
      art += '<g data-shelter="'+i+'" class="map-pin'+selected+'" transform="translate('+x+' '+y+')">'+
        (overview ? '<circle r="15"/><text y="5" text-anchor="middle">'+String.fromCharCode(65+i)+'</text>' : '<circle r="4"/>')+'</g>';
    });
    const accessibility = overview ? 'role="img" aria-label="Depot and eight shelters with the selected dry route"' : 'aria-hidden="true"';
    return '<svg class="map-preview" viewBox="0 0 '+width+' '+height+'" '+accessibility+'>'+art+'</svg>';
  }

  return {caseBounds, draw, preview};
}
