"""
Pandas-backed data analysis utilities. These functions are exposed to the
LangGraph Data Agent as "tools" it can call to inspect and analyze uploaded
datasets, and are also used directly by the upload route to compute dataset
metadata.
"""
import json
import os
from typing import Any, Dict, List, Optional

import pandas as pd
import numpy as np


def load_dataframe(filepath: str) -> pd.DataFrame:
    ext = os.path.splitext(filepath)[1].lower()
    if ext == ".csv":
        try:
            return pd.read_csv(filepath, encoding="utf-8-sig")
        except UnicodeDecodeError:
            # Older Windows spreadsheet exports commonly use Windows-1252.
            return pd.read_csv(filepath, encoding="cp1252")
    if ext in (".xlsx", ".xls"):
        return pd.read_excel(filepath)
    raise ValueError(f"Unsupported file type: {ext}")


def profile_dataframe(df: pd.DataFrame) -> Dict[str, Any]:
    """Compute dataset metadata: shape, dtypes, nulls, basic stats."""
    column_info = {col: str(dtype) for col, dtype in df.dtypes.items()}
    return {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "column_info": json.dumps(column_info),
    }


def get_preview(df: pd.DataFrame, n: int = 10) -> List[Dict[str, Any]]:
    return json.loads(df.head(n).to_json(orient="records"))


def get_stats(df: pd.DataFrame) -> Dict[str, Any]:
    """Summary stats tool — numeric describe() + null counts + dtypes."""
    numeric_df = df.select_dtypes(include=[np.number])
    describe = json.loads(numeric_df.describe().to_json()) if not numeric_df.empty else {}
    nulls = df.isnull().sum().to_dict()
    return {
        "describe": describe,
        "nulls": {k: int(v) for k, v in nulls.items()},
        "dtypes": {k: str(v) for k, v in df.dtypes.items()},
        "shape": list(df.shape),
    }


def query_dataframe(df: pd.DataFrame, pandas_query: Optional[str] = None,
                     groupby: Optional[str] = None, agg_col: Optional[str] = None,
                     agg_func: str = "mean") -> Dict[str, Any]:
    """
    Generic analysis tool callable by the agent:
    - pandas_query: a pandas `.query()` string, e.g. "sales > 1000"
    - groupby + agg_col + agg_func: aggregate analysis, e.g. group by 'region',
      aggregate 'revenue' with 'sum'
    """
    result_df = df
    if pandas_query:
        try:
            result_df = result_df.query(pandas_query)
        except Exception as e:
            return {"error": f"Invalid query: {e}"}

    if groupby and agg_col:
        try:
            grouped = result_df.groupby(groupby)[agg_col].agg(agg_func).reset_index()
            return {"result": json.loads(grouped.to_json(orient="records"))}
        except Exception as e:
            return {"error": f"Invalid aggregation: {e}"}

    return {"result": json.loads(result_df.head(50).to_json(orient="records"))}


def detect_correlations(df: pd.DataFrame, threshold: float = 0.6) -> List[Dict[str, Any]]:
    numeric_df = df.select_dtypes(include=[np.number])
    if numeric_df.shape[1] < 2:
        return []
    corr = numeric_df.corr()
    pairs = []
    cols = corr.columns
    for i in range(len(cols)):
        for j in range(i + 1, len(cols)):
            val = corr.iloc[i, j]
            if pd.notna(val) and abs(val) >= threshold:
                pairs.append({"col_a": cols[i], "col_b": cols[j], "correlation": round(float(val), 3)})
    return sorted(pairs, key=lambda x: -abs(x["correlation"]))


def detect_outliers(df: pd.DataFrame, col: str) -> Dict[str, Any]:
    if col not in df.columns or not pd.api.types.is_numeric_dtype(df[col]):
        return {"error": f"'{col}' is not a numeric column"}
    q1, q3 = df[col].quantile(0.25), df[col].quantile(0.75)
    iqr = q3 - q1
    lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    outliers = df[(df[col] < lower) | (df[col] > upper)]
    return {
        "column": col,
        "outlier_count": int(len(outliers)),
        "lower_bound": float(lower),
        "upper_bound": float(upper),
    }
    
def get_dataset_summary(df):

    stats = get_stats(df)
    correlations = detect_correlations(df)

    summary = f"""
Rows: {stats['shape'][0]}
Columns: {stats['shape'][1]}

Columns:
{', '.join(stats['dtypes'].keys())}

Missing values:
{stats['nulls']}

Numeric statistics:
{stats["describe"]}

Strong correlations:
{correlations[:5]}
"""

    return summary
