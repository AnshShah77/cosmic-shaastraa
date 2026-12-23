import { PDFDocument } from "pdfkit";
import { isAdmin } from "../lib/auth.js";
import { readReport } from "../lib/store.js";

const W=595.28,H=841.89,M=42;
const C={navy:"#17152f",navy2:"#211b3a",purple:"#4b3563",gold:"#d6b36f",lav:"#f0e8f4",lav2:"#f8f3fa",ink:"#30283b",muted:"#766d80",teal:"#78c9c4"};
const TITLES=[
 ["",""],
 ["1. CLIENT & BIRTH PROFILE","Birth details and foundational chart snapshot"],
 ["2. LAGNA CHART (D1)","North Indian Rashi chart and verified placements"],
 ["3. NAVAMSHA (D9) & PLANETARY POSITIONS","Divisional chart and natal planetary details"],
 ["4. PLANETARY MOTION, COMBUSTION & DIGNITY","Verified planetary conditions"],
 ["5. HOUSE-LORD SYNTHESIS","How the houses and their lords interact"],
 ["6. NAVAMSHA & RELATIONSHIP MATURITY","D9 themes and long-term partnership patterns"],
 ["7. VIMSHOTTARI DASHA: 2027 TIMELINE","Verified Mahadasha and Antardasha periods"],
 ["8. RUNNING DASHA INTERPRETATION","How the active planetary periods may shape your year"],
 ["9. SADE SATI & DHAIYA STATUS","Saturn relative to your natal Moon"],
 ["10. IMPORTANT PLANETARY TRANSITS OF 2027","Verified movements and dates only"],
 ["11. IMPORTANT NATAL ACTIVATIONS","Chart areas activated by verified periods and movements"],
 ["12. PERSONALIZED 2027 PREDICTIONS","Your annual themes and transitions"],
 ["13. CAREER, BUSINESS & SUCCESS","Professional direction and responsibilities"],
 ["14. MONEY & FINANCES / LOVE & RELATIONSHIPS","Resources, income and partnership patterns"],
 ["15. FAMILY & HOME / EDUCATION & LEARNING","Domestic life and development"],
 ["16. HEALTH & WELLNESS / SPIRITUAL GROWTH","Non-diagnostic wellbeing and inner development"],
 ["17. MAJOR EVENTS & TURNING POINTS","Important periods and possible developments"],
 ["18. REMEDIES & PRACTICAL GUIDANCE","Grounded, optional practices"],
 ["19. TAROT GUIDANCE FOR 2027 · I","Annual overview and career"],
 ["20. TAROT GUIDANCE FOR 2027 · II","Money and relationships"],
 ["21. TAROT GUIDANCE FOR 2027 · III","Family and education"],
 ["22. TAROT GUIDANCE FOR 2027 · IV","Wellness and spiritual growth"],
 ["23. TAROT GUIDANCE FOR 2027 · V","Major events and important periods"],
 ["24. TAROT GUIDANCE FOR 2027 · VI","Practical guidance and final advice"],
 ["25. YOUR 2027: THE BIGGER PICTURE","A balanced summary of the year"],
 ["26. A PERSONAL NOTE FROM KHYATI","A closing message from Khyati's Taroverse"]
];
const clean=v=>String(v==null?"":typeof v==="object"?JSON.stringify(v):v).normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\x20-\x7E\u00A0-\u00FF\r\n\t]/g," ");
const s=v=>v==null?"":typeof v==="string"?v:Array.isArray(v)?v.map(s).join(", "):typeof v==="object"?JSON.stringify(v):String(v);
function walk(v,out=[],d=0){if(d>7||v==null)return out;if(Array.isArray(v)){v.slice(0,100).forEach(x=>walk(x,out,d+1));return out;}if(typeof v==="object"){out.push(v);Object.values(v).forEach(x=>walk(x,out,d+1));}return out;}
function pick(o,keys){for(const k of keys)if(o?.[k]!=null&&typeof o[k]!=="object")return o[k];return "";}
function planets(data){
 const names=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"],out=[];
 for(const o of walk(data)){const name=String(pick(o,["planet","planet_name","graha","name","body"]));if(!names.includes(name)||out.some(x=>x.planet===name))continue;
 out.push({planet:name,sign:pick(o,["sign","rasi","zodiac","sign_name"]),degree:pick(o,["degree","longitude","degrees","position"]),house:pick(o,["house","house_number","bhava"]),nakshatra:pick(o,["nakshatra","star"]),pada:pick(o,["pada","nakshatra_pada"]),motion:pick(o,["motion","retrograde","is_retrograde"])});
 }return out;
}
function bg(doc,n){
 doc.save().fillColor(C.navy).rect(0,0,W,H).fill();const g=doc.linearGradient(0,0,W,H);g.stop(0,"#17152f").stop(.5,"#342348").stop(1,"#67435f");doc.fillColor(g).rect(0,0,W,H).fill();
 for(let i=0;i<130;i++){const x=(i*73+n*31)%W,y=(i*127+n*19)%H;doc.save().fillColor(i%9===0?C.gold:"#e8dcf5").opacity(i%4===0?.8:.38).circle(x,y,i%13===0?1.1:.45).fill().restore();}
 doc.save().strokeColor(C.gold).lineWidth(.8).opacity(.8).rect(20,20,W-40,H-40).stroke();doc.strokeColor(C.teal).lineWidth(1.2).moveTo(29,36).lineTo(29,112).stroke();doc.restore();
 doc.save().opacity(.12).strokeColor("#f0d59d").lineWidth(.7);for(let r=40;r<=115;r+=15)doc.circle(W/2,H-165,r).stroke();for(let a=0;a<12;a++){const t=a*Math.PI/6;doc.moveTo(W/2+Math.cos(t)*35,H-165+Math.sin(t)*35).lineTo(W/2+Math.cos(t)*115,H-165+Math.sin(t)*115).stroke();}doc.restore();
}
function base(doc,n){
 if(n>1)doc.addPage({size:"A4",margin:0});bg(doc,n);
 doc.save().fillColor(C.navy2).opacity(.9).rect(30,28,W-60,27).fill().restore();
 doc.fillColor("#f4e8d4").font("Times-Bold").fontSize(7).text("COSMIC SHAASTRA  ·  VEDIC ASTROLOGY",43,37);
 doc.fillColor("#ead8b5").font("Helvetica").fontSize(6.5).text("PARASHARI  |  LAHIRI / CHITRAPAKSHA",W-220,37,{width:175,align:"right"});
 doc.save().fillColor("#f1e9f5").opacity(.96).roundedRect(26,72,W-52,H-128,15).fill().restore();
 doc.save().strokeColor("#d6b36f").lineWidth(.8).roundedRect(31,77,W-62,H-138,12).stroke().restore();
 if(n>1){doc.fillColor(C.purple).font("Times-Bold").fontSize(15).text(TITLES[n-1][0],43,91,{width:W-86,height:22});doc.fillColor(C.muted).font("Helvetica").fontSize(7.5).text(TITLES[n-1][1],44,115,{width:W-88,height:16});}
 doc.save().strokeColor(C.gold).moveTo(43,H-43).lineTo(W-43,H-43).stroke().restore();
 doc.fillColor(C.purple).font("Helvetica").fontSize(6.5).text("PERSONALIZED VEDIC ASTROLOGY  ·  PRIVATE REPORT",43,H-34);
 doc.text(String(n),W-57,H-34,{width:18,align:"right"});
}
function heading(doc,t,y){doc.fillColor(C.purple).font("Times-Bold").fontSize(10.5).text(t,43,y,{width:509,height:15});doc.save().strokeColor(C.gold).moveTo(43,y+17).lineTo(552,y+17).stroke().restore();return y+25;}
function para(doc,t,body,y,h){doc.fillColor(C.purple).font("Times-Bold").fontSize(11).text(clean(t),43,y,{width:509,height:16});doc.fillColor(C.ink).font("Helvetica").fontSize(9.2).text(clean(s(body)||"Not available in the supplied calculation data."),43,y+22,{width:509,height:h-23,lineGap:4.2,ellipsis:true});}
function card(doc,t,b,y,h=68){doc.save().fillColor(C.lav2).strokeColor("#d9c7df").roundedRect(43,y,509,h,7).fillAndStroke().restore();doc.fillColor(C.purple).font("Times-Bold").fontSize(9).text(clean(t),54,y+8,{width:487,height:14});doc.fillColor(C.ink).font("Helvetica").fontSize(7.6).text(clean(s(b)||"Not available in the supplied chart data."),54,y+26,{width:487,height:h-32,lineGap:2,ellipsis:true});}
function table(doc,heads,rows,y,widths,rowH=25,font=6.8){
 const x=43,total=widths.reduce((a,b)=>a+b,0);doc.save().fillColor(C.navy).roundedRect(x,y,total,22,4).fill().restore();let xx=x;
 heads.forEach((v,i)=>{doc.fillColor("#fff").font("Helvetica-Bold").fontSize(font).text(clean(v),xx+5,y+7,{width:widths[i]-10,height:12,ellipsis:true});xx+=widths[i];});
 let yy=y+22;rows.forEach((r,j)=>{doc.save().fillColor(j%2?C.lav:"#fffafd").rect(x,yy,total,rowH).fill().strokeColor("#d8cadd").lineWidth(.3).rect(x,yy,total,rowH).stroke().restore();let x2=x;r.forEach((v,i)=>{doc.fillColor(C.ink).font("Helvetica").fontSize(font).text(clean(s(v)||"—"),x2+5,yy+6,{width:widths[i]-10,height:rowH-8,ellipsis:true});x2+=widths[i];});yy+=rowH;});return yy+10;
}
function drawChart(doc,data,y){
 const x=82,w=431,h=340,cx=x+w/2,cy=y+h/2;doc.save().strokeColor(C.gold).lineWidth(1.2).rect(x,y,w,h).stroke();doc.moveTo(x,y).lineTo(x+w,y+h).moveTo(x+w,y).lineTo(x,y+h).stroke();doc.moveTo(cx,y).lineTo(x+w,cy).lineTo(cx,y+h).lineTo(x,cy).closePath().stroke();doc.restore();
 const houses=[["1",cx-20,y+12],["2",x+80,y+48],["3",x+25,cy-8],["4",x+80,y+h-62],["5",cx-20,y+h-26],["6",x+w-110,y+h-62],["7",x+w-38,cy-8],["8",x+w-110,y+48],["9",cx-20,y+80],["10",x+w-110,cy+36],["11",cx-20,y+h-80],["12",x+80,cy+36]];
 const ps=planets(data),groups={};ps.forEach(p=>{const n=Number(p.house);if(n>=1&&n<=12)(groups[n]??=[]).push(p.planet);});
 houses.forEach(([n,xx,yy])=>{doc.fillColor(C.gold).font("Helvetica-Bold").fontSize(8).text(n,xx,yy,{width:45,align:"center"});const names=groups[Number(n)]||[];if(names.length)doc.fillColor(C.purple).font("Helvetica-Bold").fontSize(7).text(names.join("\n"),xx-16,yy+12,{width:78,align:"center"});});
 doc.fillColor(C.purple).font("Times-Bold").fontSize(10).text("OM",cx-10,cy-6,{width:20,align:"center"});
 doc.fillColor(C.muted).font("Helvetica").fontSize(7).text(ps.length?"Planet names are plotted only where the provider explicitly supplied a house number.":"No explicit house mapping was detected. Placements are not guessed; see the provider data in the admin record.",43,y+h+14,{width:509,height:30});
 return ps;
}

function makeAstroTarotPdf(report){return new Promise((resolve,reject)=>{
 const doc=new PDFDocument({size:"A4",margin:0,bufferPages:true,info:{Title:"Astro Tarot 2027 Report",Author:"Khyati's Taroverse"}});
 const chunks=[];doc.on("data",x=>chunks.push(x));doc.on("end",()=>resolve(Buffer.concat(chunks)));doc.on("error",reject);
 const p=report.profile||{},ch=report.chart||{},ai=report.interpretation||{},d1=ch.rasi||{},d9=ch.navamsha||{},dasha=ch.dasha||{};
 const cards=Array.isArray(ai.tarotCards)?ai.tarotCards:[],raw=Array.isArray(report.tarotCards)?report.tarotCards:[];
 const val=(x)=>x==null?"Not available in supplied data":Array.isArray(x)?x.join("\n\n"):String(x);
 const section=(n,title,body,y=145,h=580)=>{base(doc,n);para(doc,title,val(body),y,h);};
 const listRows=(arr,keys)=>Array.isArray(arr)?arr.map(o=>keys.map(k=>o?.[k]??"—")):[];
 // 1 cover
 bg(doc,1);doc.save().strokeColor(C.gold).lineWidth(1.5).rect(30,48,W-60,H-96).stroke();doc.save().fillColor(C.navy2).opacity(.93).rect(42,145,W-84,410).fill().restore();doc.save().strokeColor(C.teal).lineWidth(3).moveTo(43,151).lineTo(43,549).stroke().restore();
 doc.fillColor(C.gold).font("Times-Bold").fontSize(11).text("KHYATI'S TAROVERSE",55,178,{width:W-110,align:"center"});
 doc.fillColor("#fff").font("Times-Bold").fontSize(28).text("ASTRO TAROT 2027",55,238,{width:W-110,align:"center"});
 doc.fillColor(C.gold).font("Times-Bold").fontSize(17).text("PERSONALIZED ASTRO AND TAROT GUIDANCE",55,284,{width:W-110,align:"center"});
 doc.fillColor("#eee2f1").font("Times-Roman").fontSize(9).text("PARASHARI VEDIC ASTROLOGY · LAHIRI / CHITRAPAKSHA · 12-CARD TAROT",55,328,{width:W-110,align:"center"});
 doc.fillColor(C.gold).font("Times-Bold").fontSize(9).text("PREPARED FOR",55,391,{width:W-110,align:"center"});
 doc.fillColor("#fff").font("Times-Bold").fontSize(23).text(clean(p.name||"Client"),55,417,{width:W-110,align:"center"});
 doc.fillColor("#eee2f1").font("Times-Roman").fontSize(10).text(clean([p.dob,p.time].filter(Boolean).join(" · ")),55,459,{width:W-110,align:"center"});
 doc.text(clean(p.resolvedPlace||p.place||""),55,480,{width:W-110,align:"center"});
 doc.fillColor("#e8d8ed").font("Times-Italic").fontSize(8).text("A reflective guide combining your natal chart, planetary timing and twelve Tarot cards.",55,515,{width:W-110,align:"center"});
 doc.fillColor(C.gold).font("Helvetica").fontSize(7).text("YOUR CHART · YOUR CARDS · YOUR 2027",55,700,{width:W-110,align:"center"});
 // 2 profile
 base(doc,2);let y=heading(doc,"CLIENT & BIRTH PROFILE",145);
 y=table(doc,["BIRTH DETAIL","INFORMATION"],[["Client name",p.name],["Date of birth",p.dob],["Birth time",p.time],["Birthplace",p.place],["Resolved birthplace",p.resolvedPlace||p.place],["Latitude / longitude",[p.latitude,p.longitude].filter(v=>v!=null).join(" / ")],["Time zone",p.timezoneName||p.timezone],["Ayanamsha","N.C. Lahiri / Chitrapaksha"]],y,[155,354],29,7);
 para(doc,"PERSONAL CHART PROFILE",ai.clientProfileInterpretation||ai.lagnaInterpretation,y+10,220);
 // 3 D1
 base(doc,3);drawChart(doc,d1,155);para(doc,"KEY NATAL PLACEMENTS",ai.d1KeyPlacements||ai.lagnaInterpretation,545,150);
 // 4 D9 and positions
 base(doc,4);drawChart(doc,d9,140);
 const pp=listRows(ai.planetaryPositions,["planet","d1Sign","degree","house","nakshatraPada","starLord","d9Sign"]);
 if(pp.length)table(doc,["PLANET","D1 SIGN","DEGREE","HOUSE","NAKSHATRA / PADA","STAR LORD","D9"],pp.slice(0,10),505,[48,57,48,37,112,65,47],18,5.4);
 else para(doc,"PLANETARY POSITIONS", "Detailed D1/D9 cross-reference was not supplied in the interpretation data. See raw provider calculations in the admin record.",510,140);
 // 5 conditions
 base(doc,5);const cond=listRows(ai.planetaryConditions,["planet","motion","combustion","dignity","interpretation"]);
 if(cond.length)table(doc,["PLANET","MOTION","COMBUSTION","DIGNITY / CONDITION","INTERPRETIVE NOTE"],cond.slice(0,10),145,[55,65,75,125,189],40,5.8);
 else para(doc,"PLANETARY CONDITIONS", "Motion, combustion and dignity can only be stated when explicitly verified in the calculation data. Missing conditions are not inferred.",145,180);
 // 6 house lords
 section(6,"HOUSE-LORD SYNTHESIS",ai.houseLordSynthesis);
 // 7 relationship maturity
 section(7,"NAVAMSHA & RELATIONSHIP MATURITY",ai.relationshipMaturity||ai.navamshaInterpretation);
 // 8 dasha timeline
 base(doc,8);const ds=listRows(ai.dashaTimeline,["period","begins","ends","focus"]);
 if(ds.length)table(doc,["PERIOD","BEGINS","ENDS","FOCUS YOU SHOULD HAVE"],ds,145,[105,90,90,224],34,6.1);
 else para(doc,"VIMSHOTTARI DASHA: 2027 TIMELINE","Provider data did not establish the 2027 Mahadasha/Antardasha sequence and exact date ranges. No dates have been invented.",145,220);
 // 9 dasha narrative
 section(9,"RUNNING DASHA INTERPRETATION",ai.runningDashaInterpretation);
 // 10 saturn status
 base(doc,10);const sat=listRows(ai.sadeSatiDhaiya,["period","saturnTransit","fromMoon","sadeSati","dhaiya","indication"]);
 if(sat.length)table(doc,["PERIOD","SATURN TRANSIT","FROM MOON","SADE SATI","DHAIYA","INDICATION"],sat,145,[70,100,65,75,65,134],40,5.7);
 else para(doc,"SADE SATI & DHAIYA STATUS","The supplied calculation payload does not include a verified 2027 Saturn transit dataset and natal-Moon comparison. Status is therefore unconfirmed.",145,220);
 // 11 transits
 base(doc,11);const tr=listRows(ai.transits2027,["movement","date","sign","influence"]);
 if(tr.length)table(doc,["PLANETARY MOVEMENT","DATE","SIGN","WHAT IT MAY INFLUENCE"],tr,145,[145,75,75,214],36,6);
 else para(doc,"IMPORTANT PLANETARY TRANSITS OF 2027","Verified 2027 ingress and retrograde dates were not supplied by the calculation provider. No transit dates or sign changes are fabricated.",145,240);
 // 12 activations
 section(12,"IMPORTANT NATAL ACTIVATIONS",ai.natalActivations);
 // 13 annual
 section(13,"YOUR PERSONALIZED 2027 PREDICTIONS",ai.annualPredictions);
 // 14 career
 section(14,"CAREER, BUSINESS & SUCCESS",ai.career);
 // 15 finance/relationships
 base(doc,15);para(doc,"MONEY & FINANCES",ai.finance,145,270);para(doc,"LOVE & RELATIONSHIPS",ai.relationships,430,260);
 // 16 family/education
 base(doc,16);para(doc,"FAMILY & HOME",ai.familyHome,145,270);para(doc,"EDUCATION & LEARNING",ai.education,430,260);
 // 17 wellness/spiritual
 base(doc,17);para(doc,"HEALTH & WELLNESS",ai.wellness,145,270);para(doc,"SPIRITUAL GROWTH",ai.spiritualGrowth,430,260);
 // 18 turning points
 base(doc,18);para(doc,"MAJOR EVENTS & TURNING POINTS",ai.majorTurningPoints,145,240);
 const ip=listRows(ai.importantPeriods,["period","focus"]);if(ip.length)table(doc,["PERIOD","MAIN FOCUS"],ip.slice(0,8),405,[145,364],30,6.5);
 // 19 remedies
 base(doc,19);para(doc,"PERSONALIZED REMEDIES",ai.remedies,145,255);para(doc,"PRACTICAL GUIDANCE",ai.practicalGuidance,420,260);
 // 20-25 Tarot, two cards per page
 for(let page=0;page<6;page++){base(doc,20+page);for(let j=0;j<2;j++){const index=page*2+j;const card=cards[index]||{};const supplied=raw[index]||{};const y0=145+j*310;const cardName=card.cardName||supplied.cardName||"Card details unavailable";const orientation=card.orientation||supplied.orientation||"upright";const pos=card.position||index+1;
  doc.save().fillColor(C.lav2).strokeColor("#d9c7df").roundedRect(43,y0,509,300,8).fillAndStroke().restore();
  doc.fillColor(C.purple).font("Times-Bold").fontSize(11).text(String(pos)+". "+clean(cardName)+(orientation==="reversed"?" · REVERSED":" · UPRIGHT"),55,y0+12,{width:485,height:20});
  doc.fillColor(C.gold).font("Helvetica-Bold").fontSize(7).text(clean(card.lifeArea||["Annual Overview","Career, Business & Success","Money & Finance","Love & Relationships","Family & Home","Education & Learning","Health & Wellness","Spiritual Growth","Major Events","Important Periods","Practical Guidance","Final Advice"][index]),55,y0+36,{width:485,height:14});
  const textBody=[["INTERPRETATION",card.interpretation],["ASTROLOGY CONNECTION",card.astrologyConnection],["TIMING CONNECTION",card.timingConnection],["PREDICTION",card.prediction]];
  let yy=y0+58;const bodyHeights=[65,38,32,50];textBody.forEach(([label,body],fieldIndex)=>{const bodyHeight=bodyHeights[fieldIndex];doc.fillColor(C.purple).font("Times-Bold").fontSize(8).text(label,55,yy,{width:485,height:12});yy+=13;doc.fillColor(C.ink).font("Helvetica").fontSize(7.5).text(clean(val(body)),55,yy,{width:485,height:bodyHeight,lineGap:2.2,ellipsis:true});yy+=bodyHeight+2;});
 }}
 // 26 summary
 base(doc,26);para(doc,"YOUR 2027: THE BIGGER PICTURE",ai.biggerPicture,145,175);
 const out=listRows(ai.outlookTable,["area","outlook"]);if(out.length)table(doc,["AREA","YOUR 2027 OUTLOOK"],out.slice(0,8),350,[135,374],32,6.5);
 // 27 note
 base(doc,27);para(doc,"A PERSONAL NOTE FROM KHYATI",ai.personalNote||"May 2027 bring you clarity, confidence and the patience to take each step with awareness. Trust your ability to learn, adapt and make grounded choices.",145,260);
 card(doc,"KHYATI'S TAROVERSE","WhatsApp: +91 9157122321\nEmail: khyatistaroverse@gmail.com",445,95);
 doc.end();
});}
function makePdf(report){return new Promise((resolve,reject)=>{
 const doc=new PDFDocument({size:"A4",margin:0,bufferPages:true,info:{Title:"Cosmic Shaastra Vedic Astrology Report",Author:"Cosmic Shaastra"}});
 const chunks=[];doc.on("data",c=>chunks.push(c));doc.on("end",()=>resolve(Buffer.concat(chunks)));doc.on("error",reject);
 const p=report.profile||{},ch=report.chart||{},ai=report.interpretation||{},d1=ch.rasi||{},d9=ch.navamsha||{},dasha=ch.dasha||{},r1=planets(d1),r9=planets(d9);
 // 1 Cover
 bg(doc,1);doc.save().strokeColor(C.gold).lineWidth(1.5).rect(30,48,W-60,H-96).stroke();doc.save().fillColor(C.navy2).opacity(.92).rect(42,145,W-84,390).fill().restore();doc.save().strokeColor(C.teal).lineWidth(3).moveTo(43,151).lineTo(43,529).stroke().restore();
 doc.fillColor(C.gold).font("Times-Bold").fontSize(11).text("COSMIC SHAASTRA",55,181,{width:W-110,align:"center"});doc.fillColor("#fff").font("Times-Bold").fontSize(29).text("VEDIC ASTROLOGY",55,245,{width:W-110,align:"center"});doc.fillColor(C.gold).font("Times-Bold").fontSize(21).text("PERSONALIZED BIRTH REPORT",55,287,{width:W-110,align:"center"});doc.fillColor("#eee2f1").font("Times-Roman").fontSize(10).text("PARASHARI GUIDANCE  ·  LAHIRI / CHITRAPAKSHA",55,338,{width:W-110,align:"center"});doc.fillColor(C.gold).font("Times-Bold").fontSize(9).text("PREPARED FOR",55,402,{width:W-110,align:"center"});doc.fillColor("#fff").font("Times-Bold").fontSize(23).text(clean(p.name||"Client"),55,428,{width:W-110,align:"center"});doc.fillColor("#eee2f1").font("Times-Roman").fontSize(10).text(clean([p.dob,p.time].filter(Boolean).join(" · ")),55,474,{width:W-110,align:"center"});doc.text(clean(p.resolvedPlace||p.place||""),55,493,{width:W-110,align:"center"});doc.fillColor("#e8d8ed").font("Times-Italic").fontSize(8).text("A personalized reading based on the supplied birth chart calculations.",55,515,{width:W-110,align:"center"});doc.fillColor(C.gold).font("Helvetica").fontSize(7).text("D1 RASHI  ·  D9 NAVAMSHA  ·  VIMSHOTTARI DASHA",55,700,{width:W-110,align:"center"});doc.fillColor("#d7c7df").font("Helvetica").fontSize(6.5).text("REPORT ID  "+clean(report.id),55,740,{width:W-110,align:"center"});
 // 2 Birth profile
 base(doc,2);let y=heading(doc,"BIRTH DETAILS",145);const moon=r1.find(x=>x.planet==="Moon");const asc=pick(d1,["ascendant","lagna","ascendant_sign","lagna_sign"]);
 y=table(doc,["BIRTH DETAIL","INFORMATION"],[["Client name",p.name],["Date of birth",p.dob],["Birth time (local)",p.time],["Birthplace entered",p.place],["Resolved birthplace",p.resolvedPlace||p.place],["Latitude / longitude",[p.latitude,p.longitude].filter(v=>v!=null).join(" / ")],["Time zone",p.timezoneName||p.timezone],["Ayanamsha","Lahiri / Chitrapaksha"],["Ascendant",asc||"Not identified in provider response"],["Moon placement",moon?[moon.sign,moon.degree,moon.nakshatra].filter(Boolean).join(" · "):"Not available"]],y,[155,354],28,7);
 para(doc,"CHART OVERVIEW",ai.chartOverview||ai.executiveSummary,y+6,145);
 // 3 D1
 base(doc,3);drawChart(doc,d1,158);para(doc,"LAGNA ANALYSIS",ai.lagnaAnalysis||ai.chartOverview,545,150);
 // 4 D9
 base(doc,4);drawChart(doc,d9,158);para(doc,"NAVAMSHA INTERPRETATION",ai.navamshaAnalysis||"D9 interpretation is unavailable or the provider did not return sufficient divisional details.",545,150);
 // 5 placements
 base(doc,5);y=heading(doc,"D1 PLANETARY POSITIONS",145);if(r1.length)y=table(doc,["PLANET","SIGN","DEGREE","HOUSE","NAKSHATRA","PADA"],r1.map(r=>[r.planet,r.sign,r.degree,r.house,r.nakshatra,r.pada]),y,[55,72,65,48,170,55],25,6.2);else para(doc,"RAW D1 PROVIDER DATA",JSON.stringify(d1,null,2),y,220);
 y=heading(doc,"D9 PLANETARY POSITIONS",Math.max(y+8,430));if(r9.length)table(doc,["PLANET","SIGN","DEGREE","HOUSE","NAKSHATRA","PADA"],r9.map(r=>[r.planet,r.sign,r.degree,r.house,r.nakshatra,r.pada]).slice(0,9),y,[55,72,65,48,170,55],22,6.1);else para(doc,"D9 PROVIDER DATA","Detailed D9 placement rows were not identified in the provider response.",y,100);
 // 6 interpretations
 base(doc,6);const insights=Array.isArray(ai.planetaryInsights)?ai.planetaryInsights:[];if(insights.length)insights.slice(0,8).forEach((r,i)=>card(doc,[r.planet,r.sign,r.house].filter(Boolean).join(" · ")||"Planetary insight",r.interpretation||r.supportingFactors?.join("; "),143+i*76,68));else para(doc,"PLANETARY INTERPRETATION","Structured planetaryInsights were not returned. Check the Gemini output schema and regenerate this report.",145,160);
 // 7 Dasha
 base(doc,7);para(doc,"MAHADASHA OVERVIEW",ai.dashaOverview,145,165);para(doc,"PROVIDER VIMSHOTTARI DATA",JSON.stringify(dasha,null,2),330,340);
 // 8 antardasha
 base(doc,8);const periods=Array.isArray(ai.importantPeriods)?ai.importantPeriods:[];if(periods.length)table(doc,["PERIOD","DATES","GUIDANCE"],periods.slice(0,12).map(x=>[x.period,x.dates,x.guidance]),145,[105,105,299],38,6.7);para(doc,"TIMING INTERPRETATION",ai.dashaOverview,560,150);
 // 9 transit
 base(doc,9);para(doc,"TRANSIT & SATURN CYCLE ANALYSIS",ai.transitAnalysis||"Transit calculations were not supplied. No transit dates, Sade Sati status or Saturn-cycle claims are included unless verified calculation data is available.",145,210);para(doc,"DATA LIMITATIONS",(ai.limitations||[]).join("\n\n"),375,230);
 // 10 annual
 base(doc,10);para(doc,"YEAR-AHEAD OVERVIEW",ai.annualOverview,145,285);para(doc,"KEY THEMES",ai.executiveSummary,450,160);
 // 11 career
 base(doc,11);para(doc,"CAREER, BUSINESS & SUCCESS",ai.career,145,300);para(doc,"SUPPORTING CHART CONTEXT",ai.lagnaAnalysis||ai.chartOverview,465,145);
 // 12 finance
 base(doc,12);para(doc,"MONEY & FINANCE",ai.finance,145,305);para(doc,"PRACTICAL NOTE","Astrological interpretation is not financial advice. Evaluate investments, borrowing and major financial decisions using independent research and qualified professional guidance.",470,125);
 // 13 relationships & family
 base(doc,13);para(doc,"LOVE, MARRIAGE & RELATIONSHIPS",ai.relationships,145,260);para(doc,"FAMILY & HOME",ai.familyHome,420,175);
 // 14 education, wellness, spirituality
 base(doc,14);para(doc,"EDUCATION & LEARNING",ai.education,145,155);para(doc,"HEALTH & WELLNESS",ai.wellness,310,155);para(doc,"SPIRITUAL GROWTH",ai.spiritualGrowth,475,145);
 // 15 yogas & guidance
 base(doc,15);const yogas=Array.isArray(ai.yogas)?ai.yogas:[];if(yogas.length)table(doc,["YOGA / COMBINATION","STATUS","INTERPRETATION"],yogas.slice(0,7).map(z=>[z.name,z.verified?"Verified from supplied data":"Not verified",z.interpretation]),145,[130,100,279],42,6.4);else para(doc,"YOGAS & COMBINATIONS","No specific yoga is confirmed in the structured interpretation. A yoga is described only when all required chart conditions are verified.",145,135);para(doc,"PRACTICAL GUIDANCE",(ai.practicalGuidance||[]).map(x=>"• "+x).join("\n"),455,180);
 // 16 summary
 base(doc,16);para(doc,"THE BIGGER PICTURE",ai.closingSummary||ai.executiveSummary,145,175);table(doc,["LIFE AREA","REPORT TAKEAWAY"],[["Career",s(ai.career).slice(0,145)],["Finance",s(ai.finance).slice(0,145)],["Relationships",s(ai.relationships).slice(0,145)],["Family & home",s(ai.familyHome).slice(0,145)],["Education",s(ai.education).slice(0,145)],["Wellness",s(ai.wellness).slice(0,145)]],355,[112,397],38,6.5);para(doc,"IMPORTANT LIMITATIONS",(ai.limitations||[]).join(" · ")||"Traditional astrological perspectives, not scientifically established predictions.",635,100);
 doc.end();
});}
export default async function handler(req,res){
 res.setHeader("Cache-Control","private, no-store");if(!isAdmin(req))return res.status(401).json({error:"Please sign in again."});if(req.method!=="GET")return res.status(405).json({error:"Method not allowed"});
 try{const report=await readReport(String(req.query.id||""));if(!report)return res.status(404).json({error:"Report not found. Refresh the report list and try again."});const buffer=await makeAstroTarotPdf(report);const safeName=String(report.profile?.name||"report").normalize("NFKD").replace(/[^a-z0-9-_]/gi,"_").slice(0,40)||"report";res.statusCode=200;res.setHeader("Content-Type","application/pdf");res.setHeader("Content-Length",String(buffer.length));res.setHeader("Content-Disposition","attachment; filename=\""+safeName+"-cosmic-shaastra.pdf\"");return res.end(buffer);}
 catch(error){console.error("PDF generation failed",error);if(!res.headersSent)return res.status(500).json({error:"PDF generation failed. Please retry or contact the administrator."});return res.end();}
}