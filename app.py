from flask import Flask

app = Flask(__name__)

@app.route("/")
def home():
    return {"message": "Hello CI/CD"}

@app.route("/res/")
def root():
    return {"success": True}

if __name__ == "__main__":
    app.run(debug=True)