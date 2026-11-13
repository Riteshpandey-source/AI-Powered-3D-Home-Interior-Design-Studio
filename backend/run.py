import os
import uvicorn
from app.core.config import settings

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=port,
        reload=settings.DEBUG,
        reload_dirs=["app"]
    )
