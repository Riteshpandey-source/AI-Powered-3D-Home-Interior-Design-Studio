import uvicorn
from app.core.config import settings

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=8008,
        reload=settings.DEBUG,
        reload_dirs=["app"]
    )
