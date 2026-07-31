from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import router as main_router
from ai_routes import router as ai_router

app = FastAPI(
    title="P11HB-02 Invoice Processing AI",
    description="API para el dashboard de cuentas por pagar con chat IA",
    version="1.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "https://p11-hb-02-invoice-processing-ai.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rutas
app.include_router(main_router)
app.include_router(ai_router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)