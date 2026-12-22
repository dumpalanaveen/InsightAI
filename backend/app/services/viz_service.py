"""
Plotly-backed chart generation. Charts are returned as Plotly figure JSON
(fig.to_json()) so the React frontend can render them directly with
react-plotly.js without any server-side image rendering.
"""
from typing import Any, Dict, List, Optional

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go


def _empty_chart(message: str) -> str:
    fig = go.Figure()
    fig.add_annotation(text=message, showarrow=False, font=dict(size=16))
    return fig.to_json()


def auto_chart(df: pd.DataFrame, chart_type: str, x: Optional[str] = None,
                y: Optional[str] = None, color: Optional[str] = None,
                title: Optional[str] = None) -> str:
    """
    Generic chart builder tool. chart_type in:
    ['bar', 'line', 'scatter', 'histogram', 'pie', 'box', 'heatmap']
    Returns Plotly figure serialized to JSON.
    """
    try:
        if chart_type == "bar":
            fig = px.bar(df, x=x, y=y, color=color, title=title)
        elif chart_type == "line":
            fig = px.line(df, x=x, y=y, color=color, title=title)
        elif chart_type == "scatter":
            fig = px.scatter(df, x=x, y=y, color=color, title=title)
        elif chart_type == "histogram":
            fig = px.histogram(df, x=x, color=color, title=title)
        elif chart_type == "pie":
            fig = px.pie(df, names=x, values=y, title=title)
        elif chart_type == "box":
            fig = px.box(df, x=x, y=y, color=color, title=title)
        elif chart_type == "heatmap":
            numeric_df = df.select_dtypes(include="number")
            fig = px.imshow(numeric_df.corr(), text_auto=True, title=title or "Correlation Heatmap")
        else:
            return _empty_chart(f"Unsupported chart type: {chart_type}")

        fig.update_layout(template="plotly_white", margin=dict(l=30, r=30, t=50, b=30))
        return fig.to_json()
    except Exception as e:
        return _empty_chart(f"Could not build chart: {e}")


def auto_dashboard(df: pd.DataFrame) -> List[Dict[str, Any]]:
    from app.services.profile import fields

    charts = []
    measures, groups = fields(df)
    palette = ["#214f92", "#11978c", "#7951be", "#df7458", "#d9a12f", "#598ebc", "#be5388"]

    def add(title, trace):
        fig = go.Figure(trace)
        fig.update_layout(template="plotly_white", colorway=palette,
                          margin=dict(l=42, r=18, t=18, b=42),
                          xaxis_automargin=True, yaxis_automargin=True)
        charts.append(dict(title=title, chart_json=fig.to_json()))

    if measures:
        col = measures[0]
        values = df[col].dropna()
        add(f"{col} histogram", go.Histogram(x=values, name="Rows"))
        add(f"{col} box plot", go.Box(y=values, name=str(col), boxmean=True,
                                      marker_color=palette[1]))
        varying = [c for c in measures[:10] if df[c].nunique() > 1]
        if len(varying) >= 2:
            corr = df[varying].corr().round(2)
            add("Pearson correlation", go.Heatmap(
                z=corr.values, x=varying, y=varying, zmin=-1, zmax=1,
                colorscale=["#df7458", "#f5f8fc", "#214f92"],
                texttemplate="%{z}", hoverongaps=False))
        for date in df.columns:
            if "date" in str(date).lower() or pd.api.types.is_datetime64_any_dtype(df[date]):
                dates = pd.to_datetime(df[date], errors="coerce")
                trend = df[col].groupby(dates.dt.normalize()).mean().dropna()
                if len(trend) > 1:
                    add(f"Daily mean {col} by {date}", go.Scatter(
                        x=trend.index, y=trend.values, mode="lines+markers", name=str(col)))
                    break

    if groups:
        col = groups[0]
        counts = df[col].dropna().astype(str).value_counts()
        top = counts.head(8).iloc[::-1]
        add(f"Rows by {col}", go.Bar(x=top.values, y=top.index, orientation="h"))
        if len(counts) <= 7:
            add(f"Share by {col}", go.Pie(labels=counts.index, values=counts.values,
                hole=.38, marker_colors=palette, textinfo="percent", sort=False))
        if len(counts) > 7 or len(groups) > 1:
            tiles = counts.head(20)
            add(f"{col} by row count" + (" (top 20)" if len(counts) > 20 else ""),
                go.Treemap(labels=tiles.index, parents=[""] * len(tiles),
                           values=tiles.values, textinfo="label+value", marker_colors=palette * 3))

    names = {str(c).lower().strip(): c for c in groups}
    for left, right in [("source", "target"), ("origin", "destination"), ("from", "to")]:
        if left not in names or right not in names:
            continue
        pair = df[[names[left], names[right]]].dropna().astype(str)
        links = pair.value_counts()
        if links.empty or len(links) > 40:
            continue
        a, b = [list(pair[c].unique()) for c in pair]
        add(f"{names[left]} to {names[right]} (rows)", go.Sankey(
            node=dict(label=a + b), link=dict(value=links.values,
            source=[a.index(x) for x, y in links.index],
            target=[len(a) + b.index(y) for x, y in links.index])))
        break
    return charts
