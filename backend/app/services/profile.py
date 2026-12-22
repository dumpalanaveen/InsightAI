"""Choose useful measures and dimensions for both dashboard and PDF."""
import re


def fields(df):
    measures, groups = [], []
    numeric = df.select_dtypes(include="number")
    for c in df:
        name = str(c).lower().replace("_", " ")
        if re.search(r"\b(id|identifier|zip|postal|code|phone|date|time|year)\b", name):
            continue
        if c in numeric:
            if df[c].count():
                measures.append(c)
        elif 1 < df[c].nunique() <= 50:
            groups.append(c)
    measures.sort(key=lambda c: str(c).lower() not in ("sales", "revenue", "amount", "profit"))
    groups.sort(key=lambda c: (df[c].nunique() > 7, str(c).lower() not in ("category", "region", "segment")))
    return measures, groups
