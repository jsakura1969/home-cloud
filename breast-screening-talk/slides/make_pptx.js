const pptxgen = require('pptxgenjs');
const fs = require('fs');
const notes = JSON.parse(fs.readFileSync(process.argv[3]));
const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.title = '元気な70代を取りこぼさない';
for (let i = 1; i <= 19; i++) {
  const s = pres.addSlide();
  const f = `${process.argv[2]}/s${String(i).padStart(2,'0')}.png`;
  s.addImage({ data: 'image/png;base64,' + fs.readFileSync(f).toString('base64'), x: 0, y: 0, w: 10, h: 5.625, altText: `スライド${i}` });
  if (notes[i]) s.addNotes(notes[i]);
}
pres.writeFile({ fileName: process.argv[4] }).then(f => console.log('wrote', f));
