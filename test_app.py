from app import app

def test_home():
    client = app.test_client()

    response = client.get("/")

    assert response.status_code == 200
    assert response.json == {
        "message": "Hello CI/CD"
    }

def test_home_res():
    client = app.test_client()

    response = client.get("/res/")

    assert response.status_code == 200
    assert response.json == {
        "success": True
    }

def test_home_res1():
    client = app.test_client()

    response = client.get("/res1/")

    assert response.status_code == 200
    assert response.json == {
        "success": False
    }

