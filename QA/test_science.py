from rs_science import compare, passages

def check():
    texts = ['Смола растворяется в воде при указанных условиях опыта.',
             'Смола не растворяется в воде при указанных условиях опыта.',
             'Лак растворяется в воде при указанных условиях опыта.']
    rows = [dict(source=str(i), title=str(i),locator="1",text=t) for i,t in enumerate(texts)]
    compare(rows)
    assert rows[0]["compareSource"]=="1" and rows[1]["compareSource"]=="0"
    assert "compareSource" not in rows[2]
    note, = passages("До испытания. При увлажнении древесины может возникнуть коробление доски. После испытания.")
    assert note["context"] == ["До испытания.", "После испытания."]
    assert "Повреждения" in note["categories"] and note["status"]=="Требует проверки"
    assert not list(passages("Подрамник. Фото 3."))
    print("Science checks OK")

if __name__ == "__main__":
    check()
