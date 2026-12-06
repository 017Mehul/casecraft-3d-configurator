import { COLORS, priceDesign, snapshotURL } from './configuration.mjs';
const byId = (id) => document.getElementById(id);
const inquiryInbox = 'mglabsco@gmail.com';
function customerDetails(){return {name:byId('customerName').value.trim(),email:byId('customerEmail').value.trim(),phone:byId('customerPhone').value.trim(),company:byId('customerCompany').value.trim(),notes:byId('customerNotes').value.trim()};}
function quoteLines(customer){
  const {design:s,size,finish,hardware,items,total,version}=priceDesign(window.CaseCraft.getState());
  const reference='CC-'+Date.now().toString().slice(-8);
  const snapshot=snapshotURL(window.location.href,s);
  const lines=['CASECRAFT | PERSONALIZED QUOTATION','Quote reference: '+reference,'Prepared: '+new Date().toLocaleDateString('en-IN'),'Price book: '+version,'','CUSTOMER DETAILS','Name: '+(customer.name||'Not provided'),'Email: '+(customer.email||'Not provided'),'Phone: '+(customer.phone||'Not provided'),'Company: '+(customer.company||'Not provided'),'','CONFIGURATION','Shade: '+COLORS[s.color],'Finish: '+finish,'Hardware: '+hardware,'Size: '+size.name+' — '+size.dimensions,'Monogram: '+(s.showMonogram&&s.monogram?s.monogram:'None'),'Personalized luggage tag: '+(s.tag?'Included':'No'),'Reopen this design: '+snapshot,'','PRICE BREAKDOWN'];
  items.forEach(item=>lines.push(item[0]+': INR '+item[1].toLocaleString('en-IN')));
  lines.push('Estimated total: INR '+total.toLocaleString('en-IN'),'','Additional notes: '+(customer.notes||'None'),'','Indicative portfolio-demo quotation only. Availability and final pricing require confirmation. This is not a tax invoice or confirmed order.');
  return {text:lines.join(String.fromCharCode(10)),items,total,reference,snapshot};
}
async function downloadQuote(){
  const form=byId('quoteForm');if(!form.reportValidity())return;
  const quote=quoteLines(customerDetails());const filename='CaseCraft-Quote-'+quote.reference;
  try{
    const mod=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/+esm');
    const doc=new mod.jsPDF({unit:'mm',format:'a4'});let y=20;
    doc.setTextColor(42,45,38);doc.setFont('helvetica','bold');doc.setFontSize(22);doc.text('CASECRAFT',18,y);y+=8;
    doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('PERSONALIZED SUITCASE QUOTATION',18,y);y+=10;doc.setDrawColor(190,190,178);doc.line(18,y,192,y);y+=9;
    quote.text.split(String.fromCharCode(10)).forEach(line=>{if(line.startsWith('Reopen this design: ')){if(y>276){doc.addPage();y=20;}doc.setFont('helvetica','normal');doc.setFontSize(9);doc.textWithLink('Reopen this design online',18,y,{url:quote.snapshot});y+=5;return;}if(y>276){doc.addPage();y=20;}if(['CUSTOMER DETAILS','CONFIGURATION','PRICE BREAKDOWN'].includes(line)){y+=2;doc.setFont('helvetica','bold');doc.setFontSize(10);}else{doc.setFont('helvetica','normal');doc.setFontSize(9);}const wrapped=doc.splitTextToSize(line||' ',174);doc.text(wrapped,18,y);y+=wrapped.length*5;});
    doc.save(filename+'.pdf');window.dispatchEvent(new CustomEvent('casecraft-toast',{detail:'Quotation PDF downloaded.'}));
  }catch(err){
    const blob=new Blob([quote.text],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename+'.txt';a.click();URL.revokeObjectURL(a.href);window.dispatchEvent(new CustomEvent('casecraft-toast',{detail:'PDF service unavailable; quotation downloaded as text.'}));
  }
}
function submitInquiry(event){
  event.preventDefault();const form=byId('quoteForm');if(!form.reportValidity())return;
  const customer=customerDetails(),quote=quoteLines(customer);
  const subject='CaseCraft order inquiry — '+quote.reference;
  const body='Hello MG Labs Co,\n\nI would like to enquire about this custom suitcase.\n\n'+quote.text+'\n\nPlease contact me with availability and next steps.';
  const mailto='mailto:'+inquiryInbox+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  window.location.href=mailto;
  window.dispatchEvent(new CustomEvent('casecraft-toast',{detail:'Inquiry prepared. Review and send it in your email app.'}));
}
window.downloadQuote=downloadQuote;
window.submitInquiry=submitInquiry;
window.addEventListener('casecraft-toast',e=>{const el=byId('toast');if(!el)return;el.textContent=e.detail;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2800);});
