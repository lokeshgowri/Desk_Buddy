"""Turn a photo of a person into a background-free PNG cut-out for Desk Buddy.

Usage:  npm run cutout -- <photo> [<out.png>]
   (runs %USERPROFILE%\\.desk-buddy\\venv\\Scripts\\python.exe tools\\cutout.py)

Uses rembg's person model (u2net_human_seg). The first run downloads the model
(~176 MB) into %USERPROFILE%\\.rembg\\models; after that it works offline.
The result is trimmed to the person with a little padding, so they fill the popup.
"""

import sys
from pathlib import Path

from PIL import Image, ImageOps
from rembg import new_session, remove

MODEL = "u2net_human_seg"
MAX_SIDE = 900  # plenty for a popup; keeps the file small


def cutout(src: Path, dest: Path) -> Path:
    img = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    img.thumbnail((1600, 1600))  # faster and still sharp
    out = remove(img, session=new_session(MODEL), post_process_mask=True)

    # Drop faint halo pixels, then trim to the person.
    alpha = out.getchannel("A").point(lambda a: 0 if a < 24 else a)
    out.putalpha(alpha)
    box = alpha.getbbox()
    if not box:
        raise SystemExit("No person found in the photo.")
    pad = max(4, (box[3] - box[1]) // 40)
    box = (max(0, box[0] - pad), max(0, box[1] - pad),
           min(out.width, box[2] + pad), min(out.height, box[3] + pad))
    out = out.crop(box)
    out.thumbnail((MAX_SIDE, MAX_SIDE))
    out.save(dest, "PNG", optimize=True)
    return dest


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    src = Path(sys.argv[1])
    dest = Path(sys.argv[2]) if len(sys.argv) > 2 else src.with_name(src.stem + "-cutout.png")
    print(cutout(src, dest))


if __name__ == "__main__":
    main()
