from flask import Flask

app = Flask(__name__)

@app.route("/")
def home():
    return {"message": "Hello CI/CD"}

@app.route("/res/")
def root():
    return {"success": True}

@app.route("/res1/")
def root1():
    return {"success": False}

if __name__ == "__main__":
    app.run(debug=True)