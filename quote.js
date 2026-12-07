import { pdfSupportsText, renderQuotePdf } from './quote-pdf.mjs';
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
function downloadQuote() {
  const form=byId('quoteForm');if(!form.reportValidity())return;
  const quote=quoteLines(customerDetails()),filename='CaseCraft-Quote-'+quote.reference;
  const supported=pdfSupportsText(quote.text);
  const blob=supported
    ? new Blob([renderQuotePdf(quote.text, quote.snapshot)],{type:'application/pdf'})
    : new Blob([quote.text],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=filename+(supported?'.pdf':'.txt');
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  window.dispatchEvent(new CustomEvent('casecraft-toast',{detail:supported
    ? 'Quotation PDF downloaded.'
    : 'Quotation saved as text to preserve all characters.'}));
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
