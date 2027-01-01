"""Local passage selection. No verification or recommendation is inferred."""
import re
from collections import defaultdict

RULES = {
    "Термины": r"называют|называется|под термином|представляет собой|определяется как|defined as|refers to",
    "Состав": r"состоит из|содержит|в состав|смесью|смесь из|раствор .{0,25}%|composed of|consists of|contains? ",
    "Свойства": r"влажност|гигроскоп|растворим|растворяется в|эластичн|теплопровод|пористост|адгези|водостойк|набух|вязкост|solubility|porosity|adhesion|swelling",
    "Пигменты и связующие": r"пигмент|связующ|киновар|белил|ультрамарин|охр[ауы]|pigment|binder|vermilion|lead white",
    "Исторические технологии": r"(?:век[аеу]|столет|старых мастеров|в древност|centur|old masters).{0,90}(?:писал|примен|изготов|использ|used|paint)|(?:примен|изготов|использ|used).{0,90}(?:век|столет|centur)",
    "Старение": r"старени|деструкц|окислен|фотолиз|гидролиз|пожелтен|деградац|разрушени|degradation|oxidation|ageing|aging|yellowing",
    "Повреждения": r"кракелюр|осып|рассло|коррози|выкрашиван|скол[аы]|отсло|шелуш|вздут|трещин|деформаци|короблен|утрат[аыу]|flaking|crack|delamination|blister",
    "Исследования": r"спектр(?:о|а)|атрибуци.{0,30}анализ|инфракрасн|ультрафиолет|анализ проб|хроматограф|микроскоп|рентген|анализа проб|микрошлиф|raman|ftir|xrf|spectroscop|microscop|chromatograph",
    "Реставрационные материалы": r"осетров|рыбий клей|паралоид|beva|paraloid|реставрационн\w* (?:кле|материал|грунт|лак)|укрепляющ\w* состав|isinglass|consolidant",
    "Методики": r"укреплени|дублировани|восполнени|тонировани|очистк|воссоздани|пропитыва|промывк|удалени[яе] (?:лак|загрязн|запис)|consolidat|varnish removal|retouching",
    "Исторические рецептуры": r"(?:рецепт|recipe).{0,100}(?:век|старин|трактат|рукопис|historical|centur)|(?:старин|древн|трактат|рукопис|historical|medieval).{0,100}(?:рецепт|recipe)",
    "Ограничения": r"не допуска|недопустим|противопоказ|не следует|не рекоменду|нельзя|следует избегать|опасност|must not|should not|contraindicat|avoid ",
    "Совместимость": r"совместим|несовмест|взаимодейству|реагирует с|compatib|reacts? with",
}
patterns = {k: re.compile(v, re.I) for k,v in RULES.items()}
concept = re.compile(r"\b(?:подрамник|древесин|фарфор|эмал|пергамен|позолот|бронз|мрамор|камн|известняк|керамик|гравюр|акварел|фреск|минерал|штукатурк|полиэтилен|пэг|холст|грунт|дерев|бумаг|металл|стекл|лаков|лак[ауе]?\b|масл|кле[йея]|воск|смол|желатин|полимер|краск|живопис|красочн|пигмент|связующ|белил|киновар|карбонат|свинц|медн|гипс|мел\b|паралоид|растворител|вод[аыеу]\b|темпер|кракелюр|canvas|wood|glass|varnish|paint|pigment|ground|oil|resin|wax|glue|binder|copper|lead|solvent|paraloid)\w*",re.I)
predicate = re.compile(r"\b(?:[а-яё]{2,}(?:ет|ют|ут|ит|ат|ят|ется|ются|утся|ится|ятся|атся|али|или|ено|ены|лось|лась|лся|лись)|можно|нельзя|был\w*|необходимо|характерен|is|are|was|were|can|may|has|have|showed|contains?|causes?)\b| — ",re.I)

def passages(text):
    text = re.sub(r"(?<=[а-яa-z])-\s*\n(?=[а-яa-z])", "", text)
    sentences = re.split(r"(?<=[.!?])\s+(?=[А-ЯЁA-Z])", " ".join(text.split()))
    for i,s in enumerate(sentences):
        if not 48 <= len(s) <= 600 or not predicate.search(s) or s.endswith('?'):
            continue
        terms = sorted(set(concept.findall(s.lower())))
        if re.search(r"@|https?://|doi:|©|[.]{4}|\bAbstract\b",s,re.I) or not terms or len(re.findall(r"[а-яa-z]",s.lower())) < len(s)*.52:
            continue
        tags = [k for k,p in patterns.items() if p.search(s)]
        if not tags:
            continue
        era = "Период не определён"
        if any(k.startswith("Истори") for k in tags):
            era = "Исторический контекст"
        elif re.search(r"в настоящее время|современн|nowadays|currently",s,re.I):
            era = "Современный контекст источника"
        yield dict(text=s,context=[sentences[i-1][-220:] if i else "",sentences[i+1][:220] if i+1<len(sentences) else ""],
                   categories=tags,concepts=terms,period=era,status="Требует проверки")

def compare(records):
    groups=defaultdict(list)
    for row in records:
        for m in re.finditer(r"\b(не )?(растворим[аоы]? в \w+|растворяется в \w+|совместим[аоы]? с \w+|рекомендуется для \w+)",row['text'].lower()):
            # Require an explicit subject immediately before the predicate.
            before = row['text'][:m.start()].lower().strip()
            subject = re.search(r"^([а-яёa-z-]+(?: +[0-9]+)?)$",before)
            if not subject or not concept.fullmatch(subject[1].split()[0]):
                continue
            if subject[1] in {"воде","воду","воды"}:
                continue
            groups[(subject[1],m[2])].append((bool(m[1]),row))
    for group in groups.values():
        for negative,row in group:
            for other,ref in group:
                if other!=negative and row['source']!=ref['source']:
                    row['compare']=ref['title']+' · '+ref['locator']
                    row['compareSource']=ref['source']
                    break
