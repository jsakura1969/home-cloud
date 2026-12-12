// 編集できる PowerPoint 版を作る（文字はテキストボックス、グラフは PowerPoint のグラフ、図は図形）。
// 使い方: NODE_PATH=<pptxgenjs のある node_modules> node make_pptx_editable.js notes.json out.pptx
// 座標は 1280×720px の HTML 版に合わせ、px/96 でインチに直す。文字サイズは px×0.75 で pt に直す。
const pptxgen = require('pptxgenjs');
const fs = require('fs');
const path = require('path');
const { applyTheme } = require(process.env.APPLY_THEME);

const notes = JSON.parse(fs.readFileSync(process.argv[2]));
const OUT = process.argv[3];
const HERE = __dirname;

const HEX = { INK: '1F2A44', MUTED: '5B6475', BG: 'FCFCFB', ROSE: 'C0395B', BLUE: '2F6DB5', GRAY: 'B4B9C2',
  GREEN: '2E8B57', AMBER: 'E8A33D', LBLUE: '7FA6D6', LINE: 'E3E5E9', AXIS: 'D5D8DE', PINK: 'F6E7EC', ZONE: 'FFE9A8', CHK: '8A5A00' };
const THEME = {
  name: '安佐地区 乳がん検診',
  headFontFace: 'Yu Gothic', bodyFontFace: 'Yu Gothic',
  colors: { dk1: HEX.INK, lt1: 'FFFFFF', dk2: HEX.MUTED, lt2: HEX.BG, accent1: HEX.ROSE, accent2: HEX.BLUE,
    accent3: HEX.GRAY, accent4: HEX.GREEN, accent5: HEX.AMBER, accent6: HEX.LBLUE, hlink: HEX.BLUE, folHlink: HEX.MUTED },
};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in = 1280 x 720 px @96
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = '安佐地区における高齢者の乳がん検診の実情';
const C = pres.SchemeColor;
const K = { INK: C.text1, MUTED: C.text2, WHITE: C.background1, BG: C.background2, ROSE: C.accent1, BLUE: C.accent2,
  GRAY: C.accent3, GREEN: C.accent4, AMBER: C.accent5, LBLUE: C.accent6 };
const P = v => v / 96;
const FS = px => Math.round(px * 0.75 * 2) / 2;
const SH = pres.shapes;

// ---------- レイアウト ----------
const stripe = { rect: { x: 0, y: 0, w: P(12), h: 7.5, fill: { color: K.ROSE }, line: { color: K.ROSE, width: 0 } } };
pres.defineSlideMaster({ // 1枚目：以前の講演（COPD ショートレクチャー）の1枚目に合わせた白背景
  title: 'TITLE', background: { color: K.WHITE },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: P(585), y: P(66), w: P(650), h: P(150),
    fontSize: 32, bold: true, color: '000000', align: 'left', valign: 'middle', margin: 0 }, text: '演題' } }],
});
pres.defineSlideMaster({
  title: 'CONTENT', background: { color: K.BG },
  objects: [stripe,
    { line: { x: P(64), y: P(652), w: P(1096), h: 0, line: { color: HEX.LINE, width: 0.75 } } },
    { placeholder: { options: { name: 'title', type: 'title', x: P(64), y: P(30), w: P(1150), h: P(66),
      fontSize: 28.5, bold: true, color: K.INK, align: 'left', valign: 'middle', margin: 0 }, text: 'タイトル' } },
    { placeholder: { options: { name: 'foot', type: 'body', x: P(64), y: P(658), w: P(1096), h: P(54),
      fontSize: 9, color: K.MUTED, valign: 'top', margin: 0 }, text: '出典' } },
  ],
  slideNumber: { x: P(1180), y: P(682), w: P(70), h: P(24), fontSize: 12, color: K.MUTED, align: 'right' },
});

// ---------- 部品 ----------
function tx(s, text, o) {
  s.addText(text, { x: P(o.x), y: P(o.y), w: P(o.w), h: P(o.h), fontSize: FS(o.fs || 20), bold: !!o.b,
    color: o.c || K.INK, align: o.al || 'left', valign: o.va || 'top', margin: 0, isTextBox: true,
    lineSpacingMultiple: o.ls || 1.15, objectName: o.name, fit: 'none' });
}
// 「⟦要確認⟧」の部分を茶色の太字にする
function runs(str, base = {}) {
  return str.split(/(⟦[^⟧]*⟧)/).filter(Boolean).map(t => t.startsWith('⟦')
    ? { text: '【' + t.slice(1, -1) + '】', options: { ...base, color: HEX.CHK, bold: true } }
    : { text: t, options: { ...base } });
}
function foot(s, str) { s.addText(runs(str), { placeholder: 'foot' }); }
function title(s, str) { s.addText(str, { placeholder: 'title' }); }
function bullets(s, items, o) {
  const arr = [];
  items.forEach((it, i) => {
    const parts = Array.isArray(it) ? it : [{ text: it }];
    parts.forEach((p, j) => arr.push({ text: p.text, options: { ...(p.options || {}),
      ...(j === 0 ? { bullet: { code: '25CF', indent: FS(o.fs || 28) * 1.1 } } : {}),
      ...(j === parts.length - 1 && i < items.length - 1 ? { breakLine: true } : {}) } }));
  });
  s.addText(arr, { x: P(o.x), y: P(o.y), w: P(o.w), h: P(o.h), fontSize: FS(o.fs || 28), color: K.INK, valign: 'top',
    margin: 0, paraSpaceAfter: o.psa ?? 10, lineSpacingMultiple: 1.2, isTextBox: true, objectName: o.name || 'bullets' });
}
function card(s, o) {
  s.addShape(SH.ROUNDED_RECTANGLE, { x: P(o.x), y: P(o.y), w: P(o.w), h: P(o.h), rectRadius: 0.14,
    fill: { color: o.fill || K.WHITE }, line: { color: o.line || HEX.LINE, width: o.lw || 0.75 }, objectName: o.name || 'card' });
}
function band(s, str, o) {
  s.addShape(SH.RECTANGLE, { x: P(o.x), y: P(o.y), w: P(o.w), h: P(o.h), fill: { color: HEX.PINK }, line: { color: HEX.PINK, width: 0 }, objectName: 'band' });
  s.addShape(SH.RECTANGLE, { x: P(o.x), y: P(o.y), w: P(6), h: P(o.h), fill: { color: K.ROSE }, line: { color: K.ROSE, width: 0 }, objectName: 'band-mark' });
  tx(s, str, { x: o.x + 22, y: o.y, w: o.w - 30, h: o.h, fs: o.fs || 20, b: true, va: 'middle', name: 'band-text' });
}
function statCard(s, o) { // k=小見出し, v=大きな値, sub=補足
  card(s, o);
  tx(s, o.k, { x: o.x + 24, y: o.y + 16, w: o.w - 48, h: 26, fs: 18, c: K.MUTED });
  tx(s, o.v, { x: o.x + 24, y: o.y + 44, w: o.w - 48, h: 58, fs: o.vfs || 46, b: true, c: o.vc || K.INK, va: 'middle' });
  if (o.sub) tx(s, o.sub, { x: o.x + 24, y: o.y + 104, w: o.w - 48, h: o.h - 112, fs: 17, c: K.MUTED });
}
const axisFont = { catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', dataLabelFontFace: '+mn-lt', legendFontFace: '+mn-lt' };
function barChart(s, cats, vals, colors, o) {
  s.addChart(pres.charts.BAR, [{ name: o.series || '受診率', labels: cats, values: vals }], {
    x: P(o.x), y: P(o.y), w: P(o.w), h: P(o.h), barDir: o.dir || 'col', chartColors: colors, barGapWidthPct: o.gap ?? 60,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: o.fmt || '0.0"%"', dataLabelFontSize: o.dfs || 16,
    dataLabelFontBold: true, dataLabelColor: HEX.INK, catAxisLabelColor: HEX.INK, catAxisLabelFontSize: o.cfs || 15,
    catAxisLineShow: true, catAxisLineColor: HEX.AXIS, valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: o.max,
    valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false,
    catAxisOrientation: o.dir === 'bar' ? 'maxMin' : 'minMax', ...axisFont, objectName: o.name,
  });
}
function lineChart(s, series, cats, o) {
  s.addChart(pres.charts.LINE, series.map(([name, values]) => ({ name, labels: cats, values })), {
    x: P(o.x), y: P(o.y), w: P(o.w), h: P(o.h), chartColors: series.map(x => x[2]), lineSize: 2.5, lineDataSymbol: 'circle',
    lineDataSymbolSize: 7, showValue: !!o.values, dataLabelPosition: 't', dataLabelFormatCode: '0.0', dataLabelFontSize: 12,
    dataLabelColor: HEX.INK, catAxisLabelColor: HEX.MUTED, catAxisLabelFontSize: 12, valAxisLabelColor: HEX.MUTED,
    valAxisLabelFontSize: 11, valAxisMinVal: o.min, valAxisMaxVal: o.max, valAxisMajorUnit: o.unit || 10,
    valAxisHidden: !!o.hideVal, valGridLine: { color: 'EEF0F3', size: 0.5 }, catGridLine: { style: 'none' },
    showLegend: series.length > 1, legendPos: 'b', legendFontSize: 12, legendColor: HEX.INK,
    showTitle: !!o.title, title: o.title, titleFontSize: 13, titleColor: HEX.INK, titleFontFace: '+mn-lt', ...axisFont, objectName: o.name,
  });
}
// 症例の時間軸（スライド2・15）
function timeline(s, ox, oy, fixed) {
  const X = v => P(ox + v), Y = v => P(oy + v);
  s.addShape(SH.LINE, { x: X(40), y: Y(90), w: P(1020), h: 0, line: { color: HEX.AXIS, width: 3 }, objectName: 'tl-axis' });
  s.addShape(SH.ROUNDED_RECTANGLE, { x: X(300), y: Y(78), w: P(600), h: P(24), rectRadius: 0.04,
    fill: { color: fixed ? K.GREEN : K.ROSE, transparency: 72 }, line: { width: 0, color: fixed ? K.GREEN : K.ROSE }, objectName: 'tl-span' });
  const pts = [[200, '69歳', '最後の検診']];
  if (!fixed) pts.push([960, '76歳', 'しこり → ステージⅢ']);
  for (const [x, age, lab] of pts) {
    s.addShape(SH.OVAL, { x: X(x - 10), y: Y(80), w: P(20), h: P(20), fill: { color: K.INK }, line: { color: K.INK, width: 0 } });
    tx(s, age, { x: ox + x - 80, y: oy + 28, w: 160, h: 36, fs: 24, b: true, al: 'center' });
    tx(s, lab, { x: ox + x - 130, y: oy + 112, w: 260, h: 28, fs: 20, al: 'center' });
  }
  tx(s, '70〜75歳：毎月の外来で血圧測定・処方', { x: ox + 330, y: oy + 112, w: 540, h: 28, fs: 20, al: 'center' });
  if (!fixed) tx(s, 'この6年間、乳がん検診の話は一度もなし', { x: ox + 330, y: oy + 142, w: 540, h: 26, fs: 17, c: K.MUTED, al: 'center' });
  if (fixed) {
    s.addShape(SH.ROUNDED_RECTANGLE, { x: X(300), y: Y(6), w: P(390), h: P(44), rectRadius: 0.23, fill: { color: K.GREEN }, line: { color: K.GREEN, width: 0 } });
    tx(s, '70歳「前回の検診はいつですか？」', { x: ox + 300, y: oy + 6, w: 390, h: 44, fs: 20, b: true, c: K.WHITE, al: 'center', va: 'middle' });
    tx(s, '早期発見の機会', { x: ox + 860, y: oy + 34, w: 200, h: 30, fs: 22, b: true, c: K.GREEN, al: 'center' });
  }
}
function pngSize(f) { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }
function img(s, name, o) { // o: {x?, y, w? | h?} 中央寄せ
  const f = path.join(HERE, 'source_crops', name); const [iw, ih] = pngSize(f);
  const w = o.w || o.h * iw / ih, h = o.h || o.w * ih / iw; const x = o.x ?? (64 + (1150 - w) / 2);
  s.addImage({ path: f, x: P(x), y: P(o.y), w: P(w), h: P(h), altText: o.alt });
  return h;
}

let n = 0;
function add(layout, section) {
  n += 1;
  if (section) pres.addSection({ title: section });
  const s = pres.addSlide({ masterName: layout, sectionTitle: CUR.sec = section || CUR.sec });
  if (notes[n]) s.addNotes(notes[n]);
  return s;
}
const CUR = { sec: '' };
const SRC_R6 = '出典：広島市におけるがん検診の実施状況について（令和7年度資料、令和6年度データ）、安佐南区役所提供（資料の図表をそのまま掲載）';

// ===== 1 タイトル（写真・ロゴは差し替え用の枠）=====
function slot(s, label, o) {
  s.addShape(SH.RECTANGLE, { x: P(o.x), y: P(o.y), w: P(o.w), h: P(o.h), fill: { color: 'F1F2F4' },
    line: { color: K.GRAY, width: 1, dashType: 'dash' }, objectName: o.name });
  tx(s, label, { x: o.x, y: o.y, w: o.w, h: o.h, fs: o.fs || 18, c: K.MUTED, al: 'center', va: 'middle', name: o.name + '-label' });
}
let s = add('TITLE', '導入');
s.addShape(SH.RECTANGLE, { x: P(35), y: P(64), w: P(523), h: P(146), fill: { color: HEX.PINK }, line: { color: HEX.PINK, width: 0 }, objectName: 'event-banner' });
tx(s, '安佐地区 医師向け講演', { x: 58, y: 84, w: 480, h: 46, fs: 34, b: true, c: K.ROSE });
tx(s, '2027年1月', { x: 58, y: 140, w: 480, h: 44, fs: 30, b: true, c: K.INK });
s.addText('安佐地区における\n高齢者の乳がん検診の実情', { placeholder: 'title' });
slot(s, '写真を挿入\n（外観）', { x: 252, y: 245, w: 246, h: 357, name: 'photo-1' });
slot(s, '写真を挿入\n（待合室）', { x: 530, y: 245, w: 524, h: 357, name: 'photo-2' });
s.addText([...runs('令和9年1月　日（　）⟦日付⟧', { fontSize: FS(34) }), { text: '　櫻井 穣司', options: { fontSize: FS(34) } }],
  { x: P(110), y: P(628), w: P(700), h: P(50), color: '000000', margin: 0, valign: 'middle', isTextBox: true, objectName: 'date-speaker' });
s.addText(runs('COI：開示すべき利益相反なし⟦要確認⟧'), { x: P(112), y: P(684), w: P(600), h: P(24), fontSize: FS(15), color: K.MUTED, margin: 0, isTextBox: true, objectName: 'coi' });
slot(s, 'クリニックロゴを挿入', { x: 838, y: 640, w: 412, h: 72, name: 'logo', fs: 16 });
slot(s, 'ロゴ', { x: 1186, y: 18, w: 60, h: 54, name: 'logo-small', fs: 13 });

// ===== 2 症例 =====
s = add('CONTENT');
title(s, '76歳、しこりに気づいて初めて受診した');
bullets(s, ['高血圧で10年通院。元気で畑仕事も', '最後の検診は69歳。「もう年だから」', '診断はステージⅢ'], { x: 64, y: 118, w: 1100, h: 180 });
timeline(s, 64, 330, false);
foot(s, '本症例は説明のための架空の症例です。');

// ===== 3 キーメッセージ =====
s = add('CONTENT');
title(s, '今日お伝えしたい3つのこと');
const keys = [[112, 116, [{ text: '広島市の70代以上の受診率は ' }, { text: '14%', options: { fontSize: FS(60), color: K.ROSE } }]],
  [246, 100, [{ text: '70〜74歳は勧める　75歳以上は話して勧める' }]], [364, 100, [{ text: '一番効くのは、かかりつけ医の一言' }]]];
keys.forEach(([y, h, t], i) => {
  card(s, { x: 64, y, w: 1150, h });
  tx(s, String(i + 1), { x: 92, y, w: 50, h, fs: 46, b: true, c: K.ROSE, va: 'middle' });
  s.addText(t, { x: P(160), y: P(y), w: P(1030), h: P(h), fontSize: FS(30), bold: true, color: K.INK, valign: 'middle', margin: 0, isTextBox: true });
});
foot(s, '①広島市の算定方法による令和6年度値（2年累積受診者÷対象者。対象者は就業者・要介護4/5・被爆者健康手帳保持者を除く）。出典：広島市におけるがん検診の実施状況について（令和7年度資料）、安佐南区役所提供');

// ===== 4 罹患 =====
s = add('CONTENT', '現状');
title(s, '乳がんは60代後半にも山があり、70代以降も続く');
{ // 模式図（SVG のパスをそのまま図形にした二峰性の曲線）
  const ox = 64, oy = 112, sc = 1 / 96;
  const pt = (x, y) => ({ x: x * sc, y: y * sc });
  const c = (x1, y1, x2, y2, x, y) => ({ x: x * sc, y: y * sc, curve: { type: 'cubic', x1: x1 * sc, y1: y1 * sc, x2: x2 * sc, y2: y2 * sc } });
  const curve = [pt(0, 268 - 40), c(60, 262 - 40, 90, 150 - 40, 145, 95 - 40), c(185, 60 - 40, 205, 140 - 40, 245, 150 - 40),
    c(280, 158 - 40, 290, 80 - 40, 330, 70 - 40), c(370, 62 - 40, 390, 120 - 40, 430, 160 - 40), c(465, 195 - 40, 490, 215 - 40, 510, 225 - 40)];
  s.addShape(SH.CUSTOM_GEOMETRY, { x: P(ox + 30), y: P(oy + 40), w: P(510), h: P(230), fill: { color: K.ROSE, transparency: 82 },
    line: { width: 0, color: K.ROSE }, points: [...curve, pt(510, 230), pt(0, 230), { close: true }], objectName: 'peak-fill' });
  s.addShape(SH.CUSTOM_GEOMETRY, { x: P(ox + 30), y: P(oy + 40), w: P(510), h: P(230), line: { color: K.ROSE, width: 2.25 },
    points: curve, objectName: 'peak-line' });
  s.addShape(SH.LINE, { x: P(ox + 30), y: P(oy + 270), w: P(510), h: 0, line: { color: HEX.AXIS, width: 1.5 } });
  s.addShape(SH.LINE, { x: P(ox + 400), y: P(oy + 40), w: 0, h: P(230), line: { color: K.INK, width: 0.75, dashType: 'dash' } });
  tx(s, '国の受診率統計は69歳まで', { x: ox + 196, y: oy + 18, w: 200, h: 20, fs: 15, c: K.MUTED, al: 'right' });
  tx(s, '45〜49歳', { x: ox + 140, y: oy + 64, w: 100, h: 22, fs: 18, b: true, al: 'center' });
  tx(s, '65〜69歳', { x: ox + 302, y: oy + 42, w: 100, h: 22, fs: 18, b: true, al: 'center' });
  tx(s, '70代以降も続く', { x: ox + 430, y: oy + 112, w: 140, h: 22, fs: 17, b: true, al: 'center' });
  tx(s, '40歳', { x: ox + 30, y: oy + 278, w: 60, h: 20, fs: 16, c: K.MUTED });
  tx(s, '90歳', { x: ox + 480, y: oy + 278, w: 60, h: 20, fs: 16, c: K.MUTED, al: 'right' });
  tx(s, '模式図（目盛りなし）', { x: ox + 185, y: oy + 300, w: 200, h: 20, fs: 14, c: K.MUTED, al: 'center' });
  s.addText([{ text: '日本の乳がんは' }, { text: '二峰性', options: { bold: true } }, { text: '：45〜49歳と65〜69歳' }],
    { x: P(64), y: P(446), w: P(620), h: P(34), fontSize: FS(22), color: K.INK, margin: 0, isTextBox: true });
}
statCard(s, { x: 720, y: 116, w: 496, h: 150, k: '広島市 女性の乳がん罹患', v: '875人', sub: '令和2年（令和元年 989人）・女性の部位別で最多' });
statCard(s, { x: 720, y: 284, w: 496, h: 150, k: '広島市 乳がん死亡', v: '142人', vc: K.ROSE, sub: '令和6年（令和4・5年は各118人）・女性のがん死亡 第4位' });
foot(s, 'Hayashi N, et al. Breast Cancer, 2020（日本乳癌学会登録2017, 95,203例）／全国がん登録 広島県がん情報集計報告書（令和2年集計）／人口動態統計（いずれも広島市資料内、安佐南区役所提供）。全国の年齢階級別罹患数は確認中のため不掲載。');

// ===== 5 検診外発見 =====
s = add('CONTENT');
title(s, '高齢者の乳がんは、検診の外で見つかっている');
bullets(s, [[{ text: '75歳以上289例：検診発見は' }, { text: '16%', options: { color: K.ROSE, bold: true } }, { text: 'だけ' }],
  '検診外発見は腫瘍が大きく、リンパ節転移も多い', '続けて検診を受けていた人は、進行例が少ない（米国）'], { x: 64, y: 118, w: 600, h: 330, psa: 14 });
s.addChart(pres.charts.DOUGHNUT, [{ name: '発見経路', labels: ['検診外', '検診発見'], values: [84.1, 15.9] }], {
  x: P(820), y: P(94), w: P(300), h: P(300), chartColors: [HEX.ROSE, HEX.GRAY], holeSize: 58, showLegend: false,
  showValue: false, showPercent: false, showLabel: false, firstSliceAng: 0, dataBorder: { pt: 1, color: HEX.BG }, objectName: 'donut' });
tx(s, '84%', { x: 890, y: 204, w: 160, h: 52, fs: 44, b: true, al: 'center', va: 'middle' });
tx(s, '検診外で発見', { x: 880, y: 256, w: 180, h: 26, fs: 18, c: K.MUTED, al: 'center' });
s.addText([{ text: '■ ', options: { color: K.ROSE } }, { text: '検診外 84.1%　　' }, { text: '■ ', options: { color: K.GRAY } }, { text: '検診発見 15.9%' }],
  { x: P(770), y: P(404), w: P(400), h: P(26), fontSize: FS(18), color: K.INK, align: 'center', margin: 0, isTextBox: true });
tx(s, '乳がん死：検診発見 0例／検診外 25例（10.3%）\n※全死亡は調整後に差なし・単施設の後ろ向き研究', { x: 740, y: 444, w: 460, h: 56, fs: 17, c: K.MUTED, al: 'center' });
foot(s, 'Sato K, et al. Prev Med Rep, 2025（石巻赤十字病院、75〜98歳、単施設・後ろ向き）／Huang S, et al. JAMA Netw Open, 2025（米国SEER-Medicare、70歳以上の検診発見乳がん。前5年の検診歴あり：進行期 aOR 0.46、乳がん死 HR 0.63、観察研究）');

// ===== 6 年代別 =====
s = add('CONTENT');
title(s, '70代以上の受診率は50代の4分の1以下');
tx(s, '広島市 年代別 乳がん検診受診率（令和6年度）', { x: 64, y: 112, w: 620, h: 24, fs: 18, c: K.MUTED });
barChart(s, ['40代', '50代', '60代', '70代以上'], [56.1, 60.7, 35.2, 14.2], [HEX.GRAY, HEX.GRAY, HEX.GRAY, HEX.ROSE],
  { x: 64, y: 140, w: 620, h: 340, max: 70, dfs: 20, cfs: 16, gap: 80, name: 'age-bars' });
band(s, '国・県の受診率統計は40〜69歳だけ ＝ 70歳以上は「見えていない」', { x: 64, y: 500, w: 730, h: 50, fs: 19 });
lineChart(s, [['70代以上', [13.2, 13.8, 14.2], HEX.ROSE]], ['R4', 'R5', 'R6'], { x: 780, y: 112, w: 430, h: 260, min: 0, max: 30, values: true, title: '70代以上の推移（%）', name: 'age70-trend' });
tx(s, '3年間ほぼ横ばい', { x: 790, y: 390, w: 420, h: 34, fs: 23 });
tx(s, '区役所でも高齢者の受診状況を\n正確に示すデータは作れなかった', { x: 790, y: 428, w: 420, h: 60, fs: 19, c: K.MUTED });
foot(s, '広島市の算定方法：（前年度＋当該年度の受診者数）÷当該年度対象者数。対象者＝40歳以上人口−就業者（農林水産業除く）−要介護4/5−被爆者健康手帳保持者。国民生活基礎調査とは比較不可。出典：広島市におけるがん検診の実施状況（令和4〜6年度データ）、安佐南区役所提供⟦引用表記⟧／国・県の算定対象40〜69歳：第3期がん対策推進基本計画（平成30年閣議決定）、安佐南区役所回答（2026年11月）');

// ===== 7 区別 =====
s = add('CONTENT');
title(s, '安佐地区は市内でも受診率が高い。まだ伸ばせる');
tx(s, '区別 乳がん検診受診率（令和6年度、市全体 29.7%）', { x: 64, y: 108, w: 600, h: 24, fs: 17, c: K.MUTED });
const wards = [['安佐北', 41.9], ['佐伯', 39.3], ['安芸', 35.8], ['安佐南', 33.1], ['東', 27.8], ['西', 27.7], ['南', 23.2], ['中', 19.1]];
barChart(s, wards.map(w => w[0]), wards.map(w => w[1]), wards.map(w => (w[0].startsWith('安佐') ? HEX.BLUE : HEX.GRAY)),
  { x: 64, y: 134, w: 560, h: 450, dir: 'bar', max: 50, dfs: 15, cfs: 15, gap: 40, name: 'ward-bars' });
lineChart(s, [['安佐北', [38.2, 41.5, 42.8, 41.9], HEX.BLUE], ['安佐南', [31.7, 33.5, 33.4, 33.1], HEX.LBLUE], ['市全体', [28.4, 30.2, 30.1, 29.7], HEX.MUTED]],
  ['R3', 'R4', 'R5', 'R6'], { x: 680, y: 108, w: 540, h: 300, min: 20, max: 50, title: '推移（%）', name: 'ward-trend' });
s.addText([{ text: '安佐北区：' }, { text: '4年連続 市内1位', options: { bold: true } }, { text: '', options: { breakLine: true } },
  { text: '安佐南区：受診者 ' }, { text: '4,521人/年', options: { bold: true } }, { text: '（市内最多）' }],
  { x: P(700), y: P(424), w: P(520), h: P(76), fontSize: FS(22), color: K.INK, margin: 0, lineSpacingMultiple: 1.3, isTextBox: true });
s.addText(runs('安佐北区は高齢化率も市内最高（35.9%）⟦要確認⟧'), { x: P(700), y: P(506), w: P(520), h: P(28), fontSize: FS(18), color: K.MUTED, margin: 0, isTextBox: true });
foot(s, '共通脚注（広島市の算定方法）参照。令和3年度値・順位は安佐南区役所提供の集計表。区別×年代別の集計は資料になし。高齢化率：広島市「百歳以上高齢者の状況」令和7年度版（基準日要確認）。');

// ===== 8 年齢帯 =====
s = add('CONTENT', 'エビデンス');
title(s, '70〜74歳は指針の範囲内。上限で切らない');
{
  const ox = 64, oy = 112, X = a => 230 + (a - 40) * 13.5;
  s.addShape(SH.RECTANGLE, { x: P(ox + X(70)), y: P(oy), w: P(X(75) - X(70)), h: P(335), fill: { color: HEX.ZONE }, line: { width: 0, color: HEX.ZONE }, objectName: 'zone' });
  tx(s, '取りこぼしゾーン', { x: ox + X(72.5) - 100, y: oy + 352, w: 200, h: 26, fs: 18, b: true, c: HEX.CHK, al: 'center' });
  const rows = [[20, 'USPSTF 2024', [[40, 75, 'solid', '40〜74歳 推奨B'], [75, 90, 'hatch', '75歳〜  I（データ不足）']]],
    [100, '米国がん協会 ACS', [[45, 75, 'solid', '定期検診'], [75, 90, 'arrow', '健康で余命10年以上なら継続']]],
    [180, 'ドイツ（2024〜）', [[50, 76, 'solid', '公的検診 〜75歳に延長']]],
    [260, '広島市の検診', [[40, 90, 'arrow', '40歳以上（上限の記載なし）']]]];
  for (const [y, lab, segs] of rows) {
    tx(s, lab, { x: ox, y: oy + y + 6, w: 220, h: 28, fs: 19, b: true, va: 'middle' });
    for (const [a0, a1, kind, t] of segs) {
      const x0 = ox + X(a0), w = X(a1) - X(a0);
      if (kind === 'arrow') {
        s.addShape(SH.LINE, { x: P(x0), y: P(oy + y + 19), w: P(w), h: 0, line: { color: K.BLUE, width: 3, endArrowType: 'triangle' } });
        tx(s, t, { x: x0 - 40, y: oy + y - 16, w: w + 120, h: 22, fs: 16, al: 'center' });
      } else {
        s.addShape(SH.ROUNDED_RECTANGLE, { x: P(x0), y: P(oy + y + 4), w: P(w), h: P(30), rectRadius: 0.04,
          fill: kind === 'solid' ? { color: K.BLUE } : { color: K.BLUE, transparency: 80 }, line: { color: K.BLUE, width: kind === 'solid' ? 0 : 1.25 } });
        tx(s, t, { x: x0, y: oy + y + 4, w, h: 30, fs: 16, b: true, c: kind === 'solid' ? K.WHITE : K.INK, al: 'center', va: 'middle' });
      }
    }
  }
  for (let a = 40; a <= 90; a += 10) tx(s, `${a}歳`, { x: ox + X(a) - 30, y: oy + 334, w: 60, h: 20, fs: 16, c: K.MUTED, al: 'center' });
}
tx(s, 'USPSTFの「I」は「勧めない」ではなく「判断に足るデータがない」という意味', { x: 64, y: 506, w: 1150, h: 34, fs: 22 });
foot(s, 'US Preventive Services Task Force, JAMA, 2024／Oeffinger KC, et al.（ACS）JAMA, 2015／Hunger T, et al. RöFo, 2026（ドイツの延長）／広島市 乳がん検診の案内。広島市の検診の上限年齢・厚労省指針の「受診を特に推奨する者」の年齢⟦要確認⟧');

// ===== 9 75歳以上 =====
s = add('CONTENT');
title(s, '75歳以上は、年齢でなく元気さで決める');
card(s, { x: 64, y: 112, w: 556, h: 150 });
tx(s, '検診継続と乳がん死（米国 約100万人）', { x: 88, y: 128, w: 510, h: 24, fs: 18, c: K.MUTED });
s.addText([{ text: '70〜74歳', options: { bold: true } }, { text: '：HR ' }, { text: '0.78', options: { bold: true, color: K.BLUE } }, { text: '（減る方向）', options: { breakLine: true } },
  { text: '75〜84歳', options: { bold: true } }, { text: '：HR ' }, { text: '1.00', options: { bold: true } }, { text: '（差は見えず）' }],
  { x: P(88), y: P(158), w: P(520), h: P(90), fontSize: FS(28), color: K.INK, margin: 0, lineSpacingMultiple: 1.2, isTextBox: true });
statCard(s, { x: 64, y: 280, w: 556, h: 150, k: '利益が出るまで', v: '約10年', sub: '1000人検診で1人の乳がん死を防ぐまで 10.7年' });
card(s, { x: 660, y: 112, w: 556, h: 130 });
tx(s, '75〜84歳：10年以内に他の病気で亡くなる割合', { x: 684, y: 128, w: 510, h: 24, fs: 18, c: K.MUTED });
s.addText([{ text: '併存疾患なし ' }, { text: '約3割', options: { fontSize: FS(42), bold: true, color: K.BLUE } }, { text: '　多い ' }, { text: '約6割', options: { fontSize: FS(42), bold: true, color: K.ROSE } }],
  { x: P(684), y: P(160), w: P(520), h: P(66), fontSize: FS(26), color: K.INK, margin: 0, valign: 'middle', isTextBox: true });
card(s, { x: 660, y: 260, w: 556, h: 104 });
tx(s, '過剰診断の可能性（75〜84歳）', { x: 684, y: 274, w: 510, h: 24, fs: 18, c: K.MUTED });
tx(s, '最大 約5割', { x: 684, y: 300, w: 510, h: 54, fs: 46, b: true, va: 'middle' });
band(s, '余命10年以上の元気な方に、利益と害を話して勧める', { x: 660, y: 382, w: 556, h: 80, fs: 24 });
foot(s, 'García-Albéniz X, et al. Ann Intern Med, 2020（観察研究、余命10年以上が対象。70〜74歳：8年で1000人あたり−1.0人［95%CI −2.3〜0.1］）／Lee SJ, et al. BMJ, 2013／Demb J, et al. JNCI, 2020（29.8%／61.7%）／Richman IB, et al. Ann Intern Med, 2023（47%）');

// ===== 10 医師の推奨 =====
s = add('CONTENT');
title(s, '医師に勧められないことが、未受診の大きな要因');
bullets(s, ['「医師に勧められていない」人は受診しにくい', 'かかりつけ医がいないと受診しにくい', '先生方がいること自体が受診の条件'], { x: 64, y: 118, w: 560, h: 300, psa: 14 });
card(s, { x: 660, y: 124, w: 556, h: 80, line: K.ROSE, lw: 1.5 });
tx(s, '「先生から言われなかったから」', { x: 660, y: 124, w: 556, h: 80, fs: 30, b: true, al: 'center', va: 'middle' });
tx(s, '↓', { x: 888, y: 214, w: 100, h: 56, fs: 50, c: K.GRAY, al: 'center', va: 'middle' });
tx(s, 'かかりつけ医の一言', { x: 660, y: 280, w: 556, h: 56, fs: 40, b: true, c: K.BLUE, al: 'center', va: 'middle' });
tx(s, '米国：高齢者の検診に賛成する医師 57%\n実際に勧めていた医師 21%', { x: 660, y: 360, w: 556, h: 56, fs: 20, c: K.MUTED, al: 'center' });
foot(s, 'Schueler KM, et al. J Womens Health, 2008（221研究・約496万人、米国中心・横断研究主体。医師の推奨なし：受診の調整OR 0.16［0.08–0.33］、かかりつけ医なし：OR 0.41［0.32–0.53］）／Roetzheim RG, et al. J Am Geriatr Soc, 1995');

// ===== 11 日本のデータ =====
s = add('CONTENT');
title(s, '日本でも、通院中の約6割は乳がん検診を受けていない');
tx(s, '過去1年の乳がん検診受診（国民生活基礎調査 2013年、40〜69歳女性）　定期的に通院している人は回答者の45%', { x: 64, y: 108, w: 660, h: 46, fs: 17, c: K.MUTED });
s.addChart(pres.charts.BAR, [{ name: '受診', labels: ['定期的に通院している', '通院していない'], values: [41.2, 37.8] },
  { name: '未受診', labels: ['定期的に通院している', '通院していない'], values: [58.8, 62.2] }], {
  x: P(64), y: P(158), w: P(670), h: P(250), barDir: 'bar', barGrouping: 'stacked', chartColors: [HEX.BLUE, HEX.ROSE], barGapWidthPct: 45,
  showValue: true, dataLabelPosition: 'ctr', dataLabelFormatCode: '0.0"%"', dataLabelFontSize: 17, dataLabelFontBold: true, dataLabelColor: 'FFFFFF',
  catAxisLabelColor: HEX.INK, catAxisLabelFontSize: 15, catAxisOrientation: 'maxMin', valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 100,
  valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: true, legendPos: 't', legendFontSize: 14, legendColor: HEX.INK, ...axisFont, objectName: 'outpatient-stack' });
band(s, '外来に来ている人の約6割が、まだ受けていない', { x: 64, y: 420, w: 660, h: 54, fs: 23 });
statCard(s, { x: 760, y: 112, w: 456, h: 170, k: '通院していない人の受診（調整後）', v: 'OR 0.68', sub: '通院している人の方が受けている／60代は40代より OR 0.77' });
card(s, { x: 760, y: 300, w: 456, h: 180 });
tx(s, '未受診と関連（2016・2019年、約10万人/年）', { x: 784, y: 316, w: 420, h: 24, fs: 18, c: K.MUTED });
tx(s, '50歳以上・国保\n特定健診など他の健診を受けていない\n定期通院していない', { x: 784, y: 350, w: 420, h: 116, fs: 21, ls: 1.35 });
foot(s, 'Okui T. Asian Pac J Cancer Prev, 2021（国民生活基礎調査 匿名データ2001〜2013、40〜69歳女性、自己申告。調整OR：通院なし 0.68［0.60–0.76］、60代 0.77［0.66–0.90］）／Kawamura C, et al. Breast Cancer, 2023（同調査2016・2019、40〜74歳女性）。70歳以上の全国データはない。');

// ===== 12 確認して勧める =====
s = add('CONTENT', '明日からできること');
title(s, '明日から① 外来で「確認して、勧める」');
const bub = [['① まず確認', [{ text: '「前回の乳がん検診はいつでしたか？」' }]],
  ['② 70〜74歳・元気な70代へ', [{ text: '「70歳を過ぎても受ける意味があります。広島市の検診なら' }, { text: '70歳以上は自己負担なし', options: { bold: true } }, { text: 'ですよ」' }, ...runs('⟦要確認⟧', { fontSize: FS(15) })]],
  ['③ 75歳以上の元気な方へ', [{ text: '「治療しなくてよいものが見つかることもあります。それでも受けるか、一緒に決めましょう」' }]]];
bub.forEach(([who, t], i) => {
  const y = 112 + i * 120;
  card(s, { x: 64, y, w: 1150, h: 98, line: K.BLUE, lw: 1.5, name: 'bubble' });
  tx(s, who, { x: 90, y: y + 12, w: 1100, h: 22, fs: 16, b: true, c: K.BLUE });
  s.addText(t, { x: P(90), y: P(y + 38), w: P(1100), h: P(48), fontSize: FS(22), color: K.INK, margin: 0, valign: 'middle', isTextBox: true });
});
tx(s, '30秒の一言／看護師・受付の事前確認、問診票に1行追加でチームで聞く', { x: 64, y: 476, w: 1150, h: 30, fs: 21, c: K.MUTED });
foot(s, '広島市の乳がん検診：70歳以上は証明書の提示で自己負担なし（令和8年度）⟦令和9年度の制度⟧。台本は実践の提案で、効果を直接検証したデータはない。');

// ===== 13 予約まで =====
s = add('CONTENT');
title(s, '明日から② その場で予約まで手伝う');
const steps = [['受診券の有無を確認', '届くのは奇数年齢の方⟦要確認⟧\n「券が来ない＝対象外」の誤解に注意'],
  ['実施医療機関・集団検診を案内', '市の検診ページ、区の保健センター'], ['その場で日時を決める', '日時指定の招待（ベルギーRCT）']];
steps.forEach(([t, sub], i) => {
  const x = 64 + i * 412, w = 330;
  card(s, { x, y: 112, w, h: 290 });
  s.addShape(SH.OVAL, { x: P(x + 24), y: P(136), w: P(44), h: P(44), fill: { color: K.BLUE }, line: { color: K.BLUE, width: 0 } });
  tx(s, String(i + 1), { x: x + 24, y: 136, w: 44, h: 44, fs: 24, b: true, c: K.WHITE, al: 'center', va: 'middle' });
  tx(s, t, { x: x + 24, y: 196, w: w - 48, h: 76, fs: 27 });
  if (i === 2) {
    s.addShape(SH.ROUNDED_RECTANGLE, { x: P(x + 24), y: P(246), w: P(130), h: P(38), rectRadius: 0.08, fill: { color: K.ROSE }, line: { color: K.ROSE, width: 0 } });
    tx(s, '受診 約2倍', { x: x + 24, y: 246, w: 130, h: 38, fs: 22, b: true, c: K.WHITE, al: 'center', va: 'middle' });
  }
  s.addText(runs(sub), { x: P(x + 24), y: P(i === 2 ? 296 : 276), w: P(w - 48), h: P(90), fontSize: FS(i === 2 ? 16 : 17), color: K.MUTED, margin: 0, valign: 'top', isTextBox: true });
  if (i < 2) tx(s, '▶', { x: x + w + 14, y: 230, w: 54, h: 56, fs: 44, c: K.GRAY, al: 'center', va: 'middle' });
});
tx(s, '広島市の検診：40歳以上、2年度に1回、マンモグラフィ　／　精検結果連絡票の提出にもご協力を', { x: 64, y: 440, w: 1150, h: 34, fs: 24 });
foot(s, '広島市 乳がん検診の案内（受診券は受診時に必要）⟦令和9年度の送付対象・申込方法・安佐北区の実施機関⟧／Goossens MM, et al. Eur J Public Health, 2023（日時指定の招待：受診 RR 1.8〜2.3、絶対差 +4.4〜15.8ポイント）');

// ===== 14 リマインド =====
s = add('CONTENT');
title(s, '明日から③ リマインドで受診率は上がる');
tx(s, 'リマインダーなしと比べた受診率の上昇幅（中央値、ポイント）', { x: 64, y: 112, w: 680, h: 24, fs: 18, c: K.MUTED });
barChart(s, ['電話など強化型', 'リマインダー全体', '再受診', '文書のみ'], [15.5, 12.3, 6.0, 4.5], [HEX.ROSE, HEX.GRAY, HEX.GRAY, HEX.GRAY],
  { x: 64, y: 140, w: 680, h: 330, dir: 'bar', max: 18, fmt: '"+"0.0', dfs: 17, cfs: 16, gap: 45, series: '上昇幅', name: 'reminder-bars' });
tx(s, '※高齢者に限った試験はほとんどない', { x: 64, y: 484, w: 680, h: 24, fs: 18, c: K.MUTED });
bullets(s, ['次の外来で「受けられましたか？」', '電子カルテに目印', '受診促進策は44 RCTの統合でも有効'], { x: 790, y: 124, w: 430, h: 320, psa: 14 });
foot(s, 'The Community Guide, Cancer Screening: Client Reminders – Breast Cancer⟦数値更新⟧／Ferrari A, et al. Public Health Rev, 2025（44 RCT、OR 1.55［1.39–1.73］）／Scaioli G, et al. Eur J Cancer Prev, 2026');

// ===== 15 まとめ =====
s = add('CONTENT');
title(s, '次の外来で、一人に一言');
card(s, { x: 64, y: 112, w: 566, h: 80 });
s.addText([{ text: '70〜74歳：' }, { text: '迷わず勧める', options: { color: K.ROSE } }], { x: P(92), y: P(112), w: P(520), h: P(80), fontSize: FS(30), bold: true, color: K.INK, valign: 'middle', margin: 0, isTextBox: true });
card(s, { x: 648, y: 112, w: 566, h: 80 });
s.addText([{ text: '75歳以上：' }, { text: '元気な人に話して勧める', options: { color: K.BLUE } }], { x: P(676), y: P(112), w: P(520), h: P(80), fontSize: FS(30), bold: true, color: K.INK, valign: 'middle', margin: 0, isTextBox: true });
timeline(s, 64, 214, true);
tx(s, '「前回の乳がん検診はいつですか？」', { x: 64, y: 400, w: 1150, h: 70, fs: 44, b: true, al: 'center', va: 'middle' });
foot(s, '症例は説明のための架空の症例です。');

// ===== 16〜19 資料（区役所提供資料の図表は画像のまま） =====
s = add('CONTENT', '資料');
title(s, '【資料】広島市のがん検診受診率の推移（令和2〜6年度）');
let h1 = img(s, 'r6_trend_graph.png', { y: 106, h: 380, alt: '広島市のがん検診受診率の推移グラフ' });
img(s, 'r6_trend_breast_table.png', { y: 106 + h1 + 10, w: 860, alt: '乳がん検診受診率の推移表' });
foot(s, SRC_R6 + '。乳がん検診の受診率は（前年度＋当該年度の受診者数）÷当該年度対象者数。');
s = add('CONTENT');
title(s, '【資料】乳がん検診の年代別受診率（令和6年度）');
img(s, 'r6_age_breast.png', { y: 110, h: 500, alt: '乳がん検診の年代別受診率の表' });
foot(s, SRC_R6 + '（⑵ がん検診の年代別・男女別受診率）');
s = add('CONTENT');
title(s, '【資料】乳がん検診の区別受診状況（令和6年度）');
img(s, 'r6_ward_breast.png', { y: 104, h: 536, alt: '乳がん検診の区別受診状況の表' });
foot(s, SRC_R6 + '（⑶ がん検診の区別受診状況）');
s = add('CONTENT');
title(s, '【資料】広島市の女性のがん死亡数・がん罹患数');
tx(s, '⑵ がんの部位別死亡数（女性）', { x: 64, y: 104, w: 600, h: 26, fs: 18, b: true });
let h2 = img(s, 'r6_death_female.png', { x: 64, y: 134, w: 1040, alt: '女性のがん部位別死亡数の表' });
img(s, 'r6_incidence.png', { x: 64, y: 134 + h2 + 18, w: 760, alt: 'がん罹患数の表' });
foot(s, '出典：広島市におけるがん検診の実施状況について（令和7年度資料）資料1、安佐南区役所提供（資料の表をそのまま掲載）。死亡数：人口動態統計／罹患数：全国がん登録広島県がん情報集計報告書（令和2年集計）');

// pptxgenjs は1段落に複数の文字列があると、2つ目以降の直前にも <a:pPr> を書く（PowerPoint では不正）。それを取り除く。
async function fixMidParagraphPPr(f) {
  const JSZip = require('jszip');
  const zip = await JSZip.loadAsync(fs.readFileSync(f));
  let fixed = 0;
  for (const name of Object.keys(zip.files).filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k))) {
    const xml = await zip.file(name).async('string');
    const out = xml.replace(/<\/a:r>(?:<a:pPr[^>]*\/>|<a:pPr[^>]*>.*?<\/a:pPr>)/g, () => { fixed++; return '</a:r>'; });
    zip.file(name, out);
  }
  fs.writeFileSync(f, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  return fixed;
}
pres.writeFile({ fileName: OUT }).then(async f => {
  const fixed = await fixMidParagraphPPr(f);
  await applyTheme(f, THEME);
  console.log('wrote', f, n, 'slides; removed', fixed, 'mid-paragraph pPr');
});
