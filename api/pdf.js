import { PDFDocument } from "pdfkit";
import { isAdmin } from "../lib/auth.js";
import { readReport } from "../lib/store.js";

const NAVY = "#17172f", PURPLE = "#39294f", GOLD = "#c9a45d", INK = "#302b39", MUTED = "#766f80", PALE = "#f1eaf5";
const W = 595.28, H = 841.89, M = 48;
function header(doc, section, page) {
  doc.save().fillColor(NAVY).rect(0,0,W,30).fill();
  doc.fillColor("#eee5f2").font("Helvetica-Bold").fontSize(7).text("COSMIC SHAASTRA",M,11);
  doc.font("Helvetica").text(section.toUpperCase(),W-230,11,{width:180,align:"right"});
  doc.restore();
  doc.save().strokeColor(GOLD).lineWidth(1).moveTo(M, H-38).lineTo(W-M,H-38).stroke();
  doc.fillColor(MUTED).font("Helvetica").fontSize(7).text("PERSONALIZED VEDIC ASTROLOGY · PARASHARI · LAHIRI",M,H-27);
  doc.text(String(page),W-M-20,H-27,{width:20,align:"right"}); doc.restore();
}
function page(doc, title, subtitle, number) {
  doc.addPage({size:"A4",margin:M});
  header(doc,title,number);
  doc.fillColor(PURPLE).font("Helvetica-Bold").fontSize(17).text(title,M,55,{width:490});
  if(subtitle) doc.fillColor(MUTED).font("Helvetica").fontSize(9).text(subtitle,M,80,{width:490,lineGap:2});
  doc.y = subtitle ? 106 : 88;
}
function panel(doc,title,body,{y=doc.y,height=72}={}) {
  doc.save().roundedRect(M,y,W-2*M,height,8).fill(PALE);
  doc.fillColor(PURPLE).font("Helvetica-Bold").fontSize(10).text(title,M+14,y+12,W-2*M-28);
  doc.fillColor(INK).font("Helvetica").fontSize(8.5).text(body,M+14,y+31,W-2*M-28,{lineGap:2});
  doc.restore(); doc.y=y+height+14;
}
function table(doc, headers, rows, widths) {
  const x0=M, total=widths.reduce((a,b)=>a+b,0); let y=doc.y;
  const drawHeader=()=>{doc.save().fillColor(NAVY).rect(x0,y,total,23).fill();let x=x0;headers.forEach((h,i)=>{doc.fillColor("#fff").font("Helvetica-Bold").fontSize(7).text(String(h),x+5,y+8,widths[i]-10,{lineBreak:false});x+=widths[i];});doc.restore();y+=23;};
  drawHeader();
  for(let r=0;r<rows.length;r++){
    const vals=rows[r].map(v=>String(v??"—"));
    const heights=vals.map((v,i)=>doc.font("Helvetica").fontSize(7).heightOfString(v,{width:widths[i]-10}));
    const rh=Math.max(22,...heights.map(h=>h+10));
    if(y+rh>H-55){doc.addPage();y=50;header(doc,"CONTINUED",1);drawHeader();}
    doc.save().fillColor(r%2?"#f1eaf5":"#fff").rect(x0,y,total,rh).fill().strokeColor("#ddd4e4").lineWidth(.35).rect(x0,y,total,rh).stroke();
    let x=x0; vals.forEach((v,i)=>{doc.fillColor(INK).font("Helvetica").fontSize(7).text(v,x+5,y+6,widths[i]-10,{height:rh-8});x+=widths[i];});doc.restore();y+=rh;
  }
  doc.y=y+14;
}
function narrative(doc, title, body) {
  doc.fillColor(PURPLE).font("Helvetica-Bold").fontSize(10).text(title, M, doc.y, { width: 490 });
  doc.moveDown(.35);
  const paragraphs = String(body || "Interpretation unavailable in this report.").split(/\n\s*\n/);
  for (const paragraph of paragraphs) {
    doc.fillColor(INK).font("Helvetica").fontSize(8.5).text(paragraph, M, doc.y, { width: 490, lineGap: 3, paragraphGap: 5 });
    doc.moveDown(.45);
  }
  doc.moveDown(.35);
}
function jsonBlock(doc,title,data,max=6000){
  const raw=JSON.stringify(data??{},null,2);
  doc.fillColor(PURPLE).font("Helvetica-Bold").fontSize(10).text(title);
  doc.moveDown(.3);
  doc.fillColor(INK).font("Courier").fontSize(6.4).text(raw.slice(0,max)+(raw.length>max?"\n… truncated; inspect the complete saved chart in the admin workspace.":""),{width:490,lineGap:1});
  doc.moveDown(.8);
}
function chartDiamond(doc,title,data,number){
  page(doc,title,"North Indian house framework. Planetary placements are explained in the interpretation sections.",number);
  const x=M+15,y=160,s=465;
  doc.save().strokeColor(GOLD).lineWidth(1.2).rect(x,y,s,s).stroke();
  doc.moveTo(x,y).lineTo(x+s,y+s).moveTo(x+s,y).lineTo(x,y+s).moveTo(x+s/2,y).lineTo(x+s,y+s/2).lineTo(x+s/2,y+s).lineTo(x,y+s/2).closePath().stroke();
  doc.moveTo(x,y).lineTo(x+s,y+s).moveTo(x+s,y).lineTo(x,y+s).stroke();
  doc.restore();
  const houses=[["1",x+s/2,y+22],["2",x+72,y+85],["3",x+25,y+s/2-8],["4",x+72,y+s-105],["5",x+s/2,y+s-43],["6",x+s-110,y+s-105],["7",x+s-38,y+s/2-8],["8",x+s-110,y+85],["9",x+s/2,y+125],["10",x+s-110,y+s/2+40],["11",x+s/2,y+s-125],["12",x+72,y+s/2+40]];
  doc.font("Helvetica-Bold").fontSize(9).fillColor(GOLD);
  houses.forEach(([n,xx,yy])=>doc.text(n,xx,yy,{width:35,align:"center"}));
  doc.fillColor(PURPLE).font("Helvetica-Bold").fontSize(10).text("OM",x+s/2-10,y+s/2-8,{width:20,align:"center"});
  doc.fillColor(MUTED).font("Helvetica").fontSize(8).text("Provider calculation data is preserved below. Verify sign/house mapping before using this diagram for interpretation.",M,y+s+22,{width:490});
  doc.y=y+s+52;\n  panel(doc,"CHART DATA", "The diagram shows the 12-house framework. Planetary placements and interpretation are listed in the following report sections.", { height: 65 });
}
function makePdf(report) {
  return new Promise((resolve,reject)=>{
    const doc=new PDFDocument({size:"A4",margin:M,autoFirstPage:true,bufferPages:true,info:{Title:"Cosmic Shaastra Vedic Astrology Report",Author:"Cosmic Shaastra"}});
    // PDFKit's standard Helvetica fonts are WinAnsi-only. Normalize user/provider text
    // so a non-Latin symbol cannot crash an otherwise valid PDF download.
    const writeText = doc.text.bind(doc);
    doc.text = (value, ...args) => writeText(
      typeof value === "string"
        ? value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\x20-\x7E\u00A0-\u00FF\r\n\t]/g, " ")
        : value,
      ...args
    );
    const chunks=[]; doc.on("data",c=>chunks.push(c)); doc.on("end",()=>resolve(Buffer.concat(chunks))); doc.on("error",reject);
    const p=report.profile, chart=report.chart||{}, ai=report.interpretation||{};
    doc.save().fillColor(NAVY).rect(0,0,W,H).fill();
    doc.save().strokeColor(GOLD).lineWidth(1.4).rect(25,25,W-50,H-50).stroke().restore();
    doc.fillColor(GOLD).font("Helvetica-Bold").fontSize(10).text("COSMIC SHAASTRA",M,80,{align:"center"});
    doc.moveDown(3).fillColor("#fff").font("Helvetica-Bold").fontSize(30).text("VEDIC ASTROLOGY",M,205,{align:"center"});
    doc.fontSize(22).fillColor("#e6d5ae").text("PERSONALIZED BIRTH REPORT",M,246,{align:"center"});
    doc.moveDown(2).font("Helvetica").fontSize(10).fillColor("#d7c9de").text("PARASHARI SYSTEM · LAHIRI / CHITRAPAKSHA",M,320,{align:"center"});
    doc.fillColor(GOLD).font("Helvetica-Bold").fontSize(9).text("PREPARED FOR",M,430,{align:"center"});
    doc.fillColor("#fff").font("Helvetica-Bold").fontSize(23).text(p.name,M,455,{align:"center"});
    doc.fillColor("#e6ddea").font("Helvetica").fontSize(10).text(p.dob+" · "+p.time,M,500,{align:"center"});
    doc.text(p.place,M,518,{align:"center"});
    doc.fillColor("#d7c9de").fontSize(8).text("D1 RASHI · D9 NAVAMSHA · VIMSHOTTARI DASHA",M,680,{align:"center"});
    doc.fillColor("#b8a9c4").fontSize(7).text("REPORT ID "+report.id,M,735,{align:"center"});
    page(doc,"1. CLIENT & BIRTH PROFILE","Birth information used for the chart calculation. Confirm the exact local birth time and resolved birthplace.",2);
    table(doc,["BIRTH DETAIL","INFORMATION"],[
      ["Client name",p.name],["Date of birth",p.dob],["Birth time (local)",p.time],["Birth place entered",p.place],
      ["Resolved location",p.resolvedPlace || p.place],
      ["Latitude / Longitude",Number.isFinite(p.latitude) && Number.isFinite(p.longitude) ? p.latitude+", "+p.longitude : "Not recorded"],
      ["Time zone",p.timezoneName || "Previously supplied UTC offset"],["UTC offset (hours)",p.timezone],
      ["Ayanamsha","Lahiri / Chitrapaksha"],["Calculation provider","Navamsha API"]
    ],[160,340]);
    panel(doc,"CALCULATION NOTE","The chart is calculated from the supplied birth date and local time, with coordinates and the historical UTC offset resolved from the birthplace. If the time or location is uncertain, divisional charts and timing periods may change.",{height:82});
    chartDiamond(doc,"2. LAGNA CHART (D1)",chart.rasi,3);
    chartDiamond(doc,"3. NAVAMSHA CHART (D9)",chart.navamsha,4);
    page(doc,"4. PLANETARY POSITION & CONDITION","Planetary placements returned by the calculation provider.",5);
    jsonBlock(doc,"PLANETARY POSITIONS",chart.rasi,10000);
    panel(doc,"INTERPRETATION STATUS","This build includes validated calculation output only. Interpretive statements, dignity assessment and yoga identification are not generated yet and must not be inferred from incomplete provider fields.",{height:95});
    page(doc,"5. VIMSHOTTARI DASHA – TIMELINE","Mahadasha and Antardasha information returned by the provider.",6);
    narrative(doc,"DASHA INTERPRETATION",ai.dashaOverview || "Dasha interpretation unavailable.");
    if (Array.isArray(ai.importantPeriods) && ai.importantPeriods.length) {
      table(doc,["PERIOD","DATES","GUIDANCE"],ai.importantPeriods.map(x=>[x.period,x.dates,x.guidance]),[105,105,290]);
    }
    page(doc,"6. TRANSITS & TIMING","Transit calculations and timing data are not yet connected to this report workflow.",7);
    narrative(doc,"TRANSIT & TIMING LIMITATIONS", (ai.limitations || []).join("\n\n") || "Transit data was not supplied by the calculation provider. No transit dates have been invented.");
    page(doc,"7. ANNUAL OVERVIEW","Personalized year-ahead interpretation module.",8);
    narrative(doc,"ANNUAL OVERVIEW",ai.annualOverview || "Annual interpretation unavailable.");
    page(doc,"8. CAREER, FINANCE & RELATIONSHIPS","Thematic interpretations will be generated only from verified chart factors.",9);
    for(const t of ["CAREER, BUSINESS & SUCCESS","MONEY & FINANCE","LOVE & RELATIONSHIPS","FAMILY & HOME","EDUCATION & LEARNING","HEALTH & WELLNESS","SPIRITUAL GROWTH"]){
      panel(doc,t,"Interpretation pending. This section will require validated Parashari rules and an approved interpretation workflow.",{height:58});
    }
    page(doc,"9. IMPORTANT PERIODS & GUIDANCE","A concise review of important periods and practical guidance.",10);
    panel(doc,"IMPORTANT PERIODS","Add validated dasha transitions and transit dates here once the relevant endpoints are configured.",{height:90});
    panel(doc,"REMEDIES & PRACTICAL GUIDANCE","No gemstone, health or financial remedy is generated automatically. Any traditional remedial content should be reviewed by a qualified practitioner.",{height:100});
    page(doc,"10. FINAL SUMMARY","Summary of calculation data and review status.",11);
    table(doc,["REPORT ITEM","STATUS"],[
      ["D1 Rashi chart","Calculated by Navamsha API"],["D9 Navamsha chart","Calculated by Navamsha API"],
      ["Vimshottari Dasha","Calculated by Navamsha API"],["Transits","Not configured"],
      ["Interpretive prose",report.interpretation ? "Generated with Gemini; admin review required" : "Not generated"],["Tarot","Optional module – not included"]
    ],[180,320]);
    panel(doc,"ADMIN REVIEW","Report status: "+report.status+". Verify birth details, chart output and all interpretive content before releasing this report to a client.",{height:95});
    const range=doc.bufferedPageRange();
    for(let i=1;i<range.count;i++){
      const n=i+1; doc.switchToPage(i); header(doc,"COSMIC SHAASTRA REPORT",n);
    }
    doc.end();
  });
}
export default async function handler(req,res){
  res.setHeader("Cache-Control","private, no-store");
  if(!isAdmin(req)) return res.status(401).json({error:"Please sign in again."});
  if(req.method!=="GET") return res.status(405).json({error:"Method not allowed"});
  try{
    const report=await readReport(String(req.query.id||""));
    if(!report) return res.status(404).json({error:"Report not found. Refresh the report list and try again."});
    const buffer=await makePdf(report);
    const safeName=String(report.profile?.name||"report").normalize("NFKD").replace(/[^a-z0-9-_]/gi,"_").slice(0,40)||"report";
    res.statusCode=200;
    res.setHeader("Content-Type","application/pdf");
    res.setHeader("Content-Length",String(buffer.length));
    res.setHeader("Content-Disposition",`attachment; filename="${safeName}-cosmic-shaastra.pdf"`);
    return res.end(buffer);
  }catch(error){
    console.error("PDF generation failed",error);
    if(!res.headersSent) return res.status(500).json({error:"PDF generation failed. Please retry or contact the administrator."});
    return res.end();
  }
}
