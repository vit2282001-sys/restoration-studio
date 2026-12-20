"""Rebuild the offline sentence classifier. Python 3, scikit-learn 1.8.0."""
import json
from pathlib import Path
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.svm import LinearSVC

# Original synthetic examples. Both techniques occur in all classes.
groups = {
    'plan': [
        'Планируется укрепление {}', 'Предстоит обследовать {}',
        'Намечено исследование {}', 'Предлагается выполнить укрепление {}',
        'Предусмотрена фотофиксация {}', 'Будет выполнено обследование {}',
        'Следует уточнить состояние {}', 'Необходимо провести осмотр {}',
        'Предполагается осмотр {}', 'В дальнейшем планируется расчистка {}',
        'Предстоит провести пробы в зоне {}', 'Запланировано исследование {}',
        'Будет проведена съёмка {}', 'Планируем обследование {}',
    ],
    'done': [
        'Проведено укрепление {}', 'Сделаны снимки {}',
        'Выполнена фотофиксация {}', 'Завершено исследование {}',
        'Произведён осмотр {}', 'Выполнены пробы в зоне {}',
        'Проведена расчистка {}', 'Укрепление {} выполнено',
        'Проведены исследования {}', 'Проведён осмотр {}',
        'Составлена картограмма повреждений {}', 'Завершена расчистка {}',
        'Получены снимки {}', 'Исследование {} завершено',
    ],
    'condition': [
        'Наблюдается отставание {}', 'Видны мелкие утраты {}',
        'Выявлены потёртости {}', 'Отмечено шелушение {}',
        'Заметны деформации {}', 'Имеются утраты {}',
        'Видна трещина на поверхности {}', 'Зафиксированы повреждения {}',
        'Обнаружено расслоение {}', 'Местами утраты {}',
        'Обнаружены утраты {}', 'Видны следы прежней расчистки {}',
        'Наблюдаются трещины в толще {}', 'Заметно осыпание {}',
    ],
    'other': [
        'Описание {}', 'Схема состояния {}', 'Укрепление {}',
        'Фотографии {}', 'Исследование {}', 'Результаты обследования {}',
        'Возможно повреждение {}', 'Вероятно отставание {}',
        'Осмотр {}', 'Нет данных о состоянии {}', 'Материалы для укрепления {}',
        'Состояние {} до раскрытия', 'История {}', 'Фрагмент {}',
    ]
}
objects = ['левкаса','паволоки','масляной живописи','темперной живописи',
           'грунта','красочного слоя','лакового покрытия','основы']
samples = [(p.format(o),k) for k,phrases in groups.items() for p in phrases for o in objects]
holdout = {
    'plan':['Предстоит укрепление левкаса у лузги','Запланировано снятие загрязнений','Планируется осмотр шпонок','Будет выполнена тонировка утрат','Необходимо исследовать покрытие','Предлагается дублирование кромок'],
    'done':['Выполнено дублирование кромок','Проведена съёмка иконы в УФ','Сделаны пробы расчистки олифы','Завершена работа на обороте доски','Проведены пробные укрепления','Выполнены тонировки на фоне'],
    'condition':['Видны трещины вдоль стыка досок','Обнаружены разрывы холста','Наблюдается осыпание темперы','Отмечено вздутие левкаса','Имеются прорывы у кромки','Заметны следы записей'],
    'other':['Схема шпонок','Фотографии оборота','Результаты совета','Осмотр иконы','Автор неизвестен','Вероятно, поздняя вставка'],
}
v = CountVectorizer(token_pattern=r'[а-яё]+',binary=True)
X = v.fit_transform([s for s,k in samples])
m = LinearSVC(C=.6,random_state=0).fit(X,[k for s,k in samples])
weights = {word:[round(float(w)*1000) for w in row] for word,row in zip(v.get_feature_names_out(),m.coef_.T)}
model = dict(labels=list(m.classes_),bias=[round(float(w)*1000) for w in m.intercept_],words=weights,margin=420)
right = unknown = total = 0
for k,phrases in holdout.items():
    for phrase in phrases:
        assert phrase not in {s for s,_ in samples}
        scores = model['bias'][:]
        for word in set(v.build_analyzer()(phrase)):
            if word in weights:
                scores = [a+b for a,b in zip(scores,weights[word])]
        top,second = sorted(scores,reverse=True)[:2]
        total += 1
        if top-second < model['margin']:
            unknown += 1
        elif model['labels'][scores.index(top)] == k:
            right += 1
        else:
            print('miss',phrase,model['labels'][scores.index(top)])
print(len(samples),'training;',total,'holdout;',right,'correct;',unknown,'abstentions')
f = Path(__file__).resolve().parents[1]/'Resources/assistant.js'
s = f.read_text(encoding='utf-8')
start = s.index('const deskModel=')
script = s[:start]+'const deskModel='+json.dumps(model,ensure_ascii=False,separators=(',',':'))+';'+s[s.index('\n',start):]
f.write_bytes(script.encode('utf-8'))
