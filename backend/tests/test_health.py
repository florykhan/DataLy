def test_root(client):
    r = client.get("/")
    assert r.status_code == 200
    assert r.json()["app"] == "DataLy"


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"
