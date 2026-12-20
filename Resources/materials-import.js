"use strict";
// Classification for pages offered to the materials catalogue. A match is only
// a candidate; encyclopaedic/list pages are always excluded.
window.StudioMaterialImport = (() => {
 const reject = /^(list of|список|хронология|происхождение названий|chemical elements|химические элементы|америций|актиний|азот)(\b|\s|$)/i;
 const groups = [
  ["Пигменты", /пигмент|краска|азурит|малахит|ультрамарин|киновар|охра|pigment|paint|azurite|malachite/i],
  ["Связующие и медиумы", /связующ|льняное масло|олифа|темпера|казеин|gum arabic|binder|drying oil|tempera/i],
  ["Грунты и левкасы", /грунт|левкас|gesso|ground layer/i],
  ["Тканые основы", /волокн|холст|ткан|canvas|fibre|fiber|textile/i],
  ["Деревянные основы", /древес|деревян|доска|wooden panel|wood support/i],
  ["Клеи и проклейки", /клей|кле[её]в|adhesive|glue|paste/i],
  ["Лаки и смолы", /лак|смол|varnish|resin/i],
  ["Методы анализа", /спектроскоп|хроматограф|рентгенофлуор|микроскоп|spectroscopy|chromatography|analysis method/i],
  ["Исторические технологии", /технолог|дублирован|золочен|расчистк|lining technique|historical technique/i]
 ];
 function classify(title, text="") {
  const label = `${title||""} ${text||""}`;
  if (reject.test(String(title||"").trim()) || /\b(list of chemical elements|periodic table|chemical element)\b/i.test(label)) return null;
  return groups.find(([, pattern]) => pattern.test(label))?.[0] || null;
 }
 function pageCount(total, perPage) { return total > 0 ? Math.ceil(total / perPage) : 0; }
 return Object.freeze({classify,pageCount});
})();
