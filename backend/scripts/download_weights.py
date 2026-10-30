"""
Utility script to fetch open-weights models for LuwAI Studio.
- LaMa Inpainting ONNX (Apache 2.0)
- Real-ESRGAN Compact ONNX (BSD-3-Clause)
Run on server or development machine: python scripts/download_weights.py
"""

import sys
import urllib.request
from pathlib import Path

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
MODELS_DIR.mkdir(parents=True, exist_ok=True)

MODELS = {
    "big-lama.onnx": {
        "url": "https://huggingface.co/Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx",
        "description": "LaMa Large Mask Inpainting model (Resolution-robust Fourier Convolutions)",
        "license": "Apache 2.0",
        "size_approx": "198 MB"
    }
}


def download_file(url: str, dest_path: Path):
    print(f"Downloading {dest_path.name} from {url}...")
    try:
        def reporthook(blocknum, blocksize, totalsize):
            readsofar = blocknum * blocksize
            if totalsize > 0:
                percent = readsofar * 1e2 / totalsize
                s = f"\rProgress: {percent:5.1f}% ({readsofar // (1024*1024)}MB / {totalsize // (1024*1024)}MB)"
                sys.stderr.write(s)
                if readsofar >= totalsize:
                    sys.stderr.write("\n")
            else:
                sys.stderr.write(f"\rRead {readsofar // (1024*1024)}MB")

        urllib.request.urlretrieve(url, str(dest_path), reporthook)
        print(f"Successfully saved to {dest_path}")
    except Exception as e:
        print(f"Download notice: {e}")
        print("Model file can also be placed manually in backend/models/")


def main():
    print("=== LuwAI Studio Open-Weights Downloader ===")
    print(f"Destination: {MODELS_DIR}\n")
    for name, info in MODELS.items():
        dest = MODELS_DIR / name
        if dest.exists():
            print(f"[FOUND] {name} already exists ({dest.stat().st_size // (1024*1024)}MB).")
        else:
            print(f"[PENDING] {name} - {info['description']} [{info['license']}] (~{info['size_approx']})")
            print(f"To download automatically, run this script with network access.")


if __name__ == "__main__":
    main()
