import os
import sys
import time
import re
import urllib.parse
import httpx
from PIL import Image
import io

ROOM_SEMANTIC_SPECS = {
    "Living Room": (
        "Masterpiece photorealistic luxury modern living room interior, plush 3-seater modular bouclé sectional sofa, "
        "designer sculptural lounge armchair, low-profile Calacatta marble coffee table, minimalist floating media console with OLED TV, "
        "recessed 2700K warm LED ceiling lighting, floor-to-ceiling sheer linen drapes, European white oak chevron timber flooring, "
        "large plush wool area rug, curated abstract wall art, potted indoor fiddle leaf fig plant in ceramic pot, architectural digest 8k"
    ),
    "Bedroom": (
        "Masterpiece photorealistic luxury Scandinavian master bedroom interior, low platform king bed with fluted upholstered headboard, "
        "layered crisp white linen duvet with textured throw, dual matching floating oak nightstands with brass reading lamps, "
        "floor-to-ceiling built-in minimalist wardrobe, wide-plank blonde oak timber flooring, high-pile wool area rug under bed, "
        "warm ambient cove lighting, architectural digest editorial 8k"
    ),
    "Kids Room": (
        "Masterpiece photorealistic Scandinavian children's kids room interior, custom light birch wood bunk bed with safety guardrail, "
        "playful pastel yellow and sky blue soft bedding, ergonomic child study desk with white wooden chair, low cubby toy storage bins, "
        "wall-mounted front-facing book ledges with colorful books, cozy canvas teepee tent reading nook with soft floor cushions, "
        "hypoallergenic patterned rug, warm cloud pendant lighting, bright daylight, architectural digest 8k"
    ),
    "Kitchen": (
        "Masterpiece photorealistic luxury modern open-concept kitchen interior, handleless floor-to-ceiling flat-panel matte greige cabinetry, "
        "large honed marble waterfall island with breakfast bar and three minimalist oak barstools, undermount composite sink with gooseneck faucet, "
        "flush induction range cooktop, integrated wall ovens, architectural linear pendant light over island, large-format porcelain tile floor, 8k"
    ),
    "Bathroom": (
        "Masterpiece photorealistic high-end luxury bathroom interior, floating double vanity with twin undermount stone sinks, "
        "matte black wall-mounted faucets, large illuminated anti-fog LED mirror, walk-in frameless glass wetroom shower with rain head, "
        "freestanding oval soaking bathtub, 60x120cm travertine porcelain wall and floor tiles, recessed warm niche lighting, architectural digest 8k"
    ),
    "Dining Room": (
        "Masterpiece photorealistic contemporary dining room interior, solid European oak 8-seater dining table, "
        "six upholstered ergonomic dining chairs, sculptural multi-globe brass pendant chandelier centered overhead, "
        "matching low-profile wood sideboard credenza, large minimalist round wall mirror, herringbone hardwood flooring, "
        "textured wool area rug, architectural digest editorial 8k"
    ),
    "Home Office": (
        "Masterpiece photorealistic modern executive home office interior, spacious walnut and matte black steel executive desk, "
        "high-back ergonomic mesh office chair, dual desktop monitors, built-in floor-to-ceiling bookshelf with integrated filing cabinetry, "
        "acoustic wood slat accent wall paneling, architectural task lamp, potted snake plant, natural daylight, architectural digest 8k"
    ),
    "Balcony": (
        "Masterpiece photorealistic luxury modern apartment outdoor balcony terrace, weather-resistant teak and woven rattan outdoor sofa lounge set "
        "with plush cream cushions, round bistro coffee table, modern black steel railing overlooking sunny city skyline, "
        "outdoor timber decking tiles, lush vertical green wall with cascading ivy and ferns, terracotta potted plants, warm festoon fairy lights, 8k"
    )
}

os.makedirs("storage/outputs/all_8_rooms", exist_ok=True)

def fetch_with_cooldown(prompt: str, filename: str) -> bool:
    encoded = urllib.parse.quote(prompt)
    url = f"https://image.pollinations.ai/prompt/{encoded}?nologo=true&width=1024&height=768"
    
    for attempt in range(3):
        try:
            print(f"Requesting (attempt {attempt+1})...")
            r = httpx.get(url, timeout=45.0)
            if r.status_code == 200 and len(r.content) > 5000:
                with open(filename, "wb") as f:
                    f.write(r.content)
                im = Image.open(filename)
                print(f"SUCCESS! Saved {filename} ({im.size})")
                return True
            elif r.status_code == 402:
                msg = r.json().get("error", {}).get("message", "")
                print(f"Rate limited (402): {msg}")
                match = re.search(r"Retry after (\d+)s", msg)
                wait_sec = int(match.group(1)) + 2 if match else 46
                print(f"Cooldown: waiting {wait_sec} seconds before retrying...")
                time.sleep(wait_sec)
            else:
                print(f"Unexpected status {r.status_code}: {r.text[:150]}")
                time.sleep(5)
        except Exception as e:
            print(f"Request error: {e}")
            time.sleep(5)
    return False

# Generate the remaining 6 room types (Living Room & Bathroom already succeeded)
for room, prompt in ROOM_SEMANTIC_SPECS.items():
    clean_name = room.lower().replace(" ", "_")
    target_path = f"storage/outputs/all_8_rooms/{clean_name}.jpg"
    
    # Check if already generated in earlier test
    prev_path = f"storage/outputs/all_rooms/{clean_name}.jpg"
    if os.path.exists(prev_path) and os.path.getsize(prev_path) > 10000:
        print(f"\nReusing verified output for {room} from {prev_path}...")
        with open(prev_path, "rb") as fin, open(target_path, "wb") as fout:
            fout.write(fin.read())
        continue

    print(f"\n==========================================")
    print(f"GENERATING: {room}")
    print(f"==========================================")
    ok = fetch_with_cooldown(prompt, target_path)
    if not ok:
        print(f"ERROR: Could not generate {room}!")

print("\nAll 8 room generation process completed!")
