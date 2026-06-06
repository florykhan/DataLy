"""Rule-based chart recommender tests."""

from app.pipeline.spark.chart_recommender import recommend_charts


def _col(name, semantic, dtype="string", unique=10):
    return {
        "name": name,
        "dtype": dtype,
        "semantic_type": semantic,
        "unique_count": unique,
        "missing_pct": 0.0,
    }


def test_empty_inputs_return_no_charts():
    assert recommend_charts([], 0) == []
    assert recommend_charts([_col("x", "numeric", "float")], 0) == []


def test_time_series_and_bar_recommended():
    cols = [
        _col("ts", "datetime", "datetime", unique=100),
        _col("region", "categorical", "string", unique=4),
        _col("amount", "numeric", "float", unique=80),
    ]
    recs = recommend_charts(cols, 100)
    types = {r["chart_type"] for r in recs}
    assert "line" in types
    assert "bar" in types
    # Highest priority (lowest number) should be first.
    assert recs[0]["priority"] <= recs[-1]["priority"]


def test_scatter_for_two_numerics():
    cols = [
        _col("a", "numeric", "float", unique=50),
        _col("b", "numeric", "float", unique=50),
    ]
    recs = recommend_charts(cols, 50)
    assert "scatter" in {r["chart_type"] for r in recs}


def test_pie_only_for_low_cardinality():
    high_card = [_col("city", "categorical", "string", unique=40)]
    low_card = [_col("status", "categorical", "string", unique=3)]
    assert "pie" not in {r["chart_type"] for r in recommend_charts(high_card, 200)}
    assert "pie" in {r["chart_type"] for r in recommend_charts(low_card, 200)}


def test_legacy_keys_present():
    cols = [_col("region", "categorical", "string", 3), _col("amt", "numeric", "float", 50)]
    for rec in recommend_charts(cols, 100):
        assert set(["chart_type", "x_column", "y_column", "reason"]).issubset(rec.keys())
