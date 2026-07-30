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
    """
    Auto-generate a set of sensible starter charts for a freshly uploaded
    dataset: distribution of numeric columns, top categories, correlation
    heatmap, and a time series if a date column is detected.
    """
    charts = []
    numeric_cols = df.select_dtypes(include="number").columns.tolist()
    categorical_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()
    date_cols = [c for c in df.columns if "date" in c.lower() or "time" in c.lower()]

    if numeric_cols:
        col = numeric_cols[0]
        charts.append({
            "title": f"Distribution of {col}",
            "chart_json": auto_chart(df, "histogram", x=col, title=f"Distribution of {col}"),
        })

    if categorical_cols:
        col = categorical_cols[0]
        top = df[col].value_counts().head(10).reset_index()
        top.columns = [col, "count"]
        charts.append({
            "title": f"Top {col} categories",
            "chart_json": auto_chart(top, "bar", x=col, y="count", title=f"Top {col} categories"),
        })

    if len(numeric_cols) >= 2:
        charts.append({
            "title": "Correlation Heatmap",
            "chart_json": auto_chart(df, "heatmap", title="Correlation Heatmap"),
        })

    if date_cols and numeric_cols:
        try:
            tmp = df.copy()
            tmp[date_cols[0]] = pd.to_datetime(tmp[date_cols[0]], errors="coerce")
            tmp = tmp.dropna(subset=[date_cols[0]]).sort_values(date_cols[0])
            charts.append({
                "title": f"{numeric_cols[0]} over time",
                "chart_json": auto_chart(tmp, "line", x=date_cols[0], y=numeric_cols[0],
                                          title=f"{numeric_cols[0]} over time"),
            })
        except Exception:
            pass

    return charts
