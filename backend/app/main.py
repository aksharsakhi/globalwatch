from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import satellites

app = FastAPI(
    title="GlobalWatch API",
    description="Real-time global situation awareness platform",
    version="0.1.0"
)

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(satellites.router, prefix="/api/satellites", tags=["satellites"])

@app.get("/")
async def root():
    return {"message": "GlobalWatch API", "version": "0.1.0"}

@app.get("/health")
async def health():
    return {"status": "healthy"}
