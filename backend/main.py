from fastapi import FastAPI

app = FastAPI(title="DataLy API")

@app.get("/home")
def check():
    return {"message": "ok!"}