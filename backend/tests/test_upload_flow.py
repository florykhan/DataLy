import io

import pytest


@pytest.fixture
def sample_csv():
    return io.BytesIO(b"region,amount\nWest,100\nEast,200\n")


def test_upload_and_profile(client, sample_csv):
    files = {"file": ("test.csv", sample_csv, "text/csv")}
    r = client.post("/api/datasets/upload", files=files)
    assert r.status_code == 200
    dataset_id = r.json()["dataset_id"]

    detail = client.get(f"/api/datasets/{dataset_id}")
    assert detail.status_code == 200
    assert detail.json()["status"] == "completed"

    profile = client.get(f"/api/datasets/{dataset_id}/profile")
    assert profile.status_code == 200
    assert profile.json()["row_count"] == 2
    assert len(profile.json()["chart_recommendations"]) >= 1

    charts = client.get(f"/api/datasets/{dataset_id}/charts")
    assert charts.status_code == 200
