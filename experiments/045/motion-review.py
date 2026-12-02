"""Decode real playback recordings and pick one frame per observed stage."""
import json
import subprocess
from pathlib import Path

from sheets import EVIDENCE, sheet

ROOT = Path(__file__).resolve().parents[2]
FOLDER = EVIDENCE / "motion"
WORK = EVIDENCE.parent / "work" / "motion-frames"
WORK.mkdir(parents=True, exist_ok=True)
records = json.loads((FOLDER / "playback.json").read_text(encoding="utf-8"))
reviews, rows = [], []

for record in records:
    video = ROOT / record["file"]
    report = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames",
                                      "-show_entries", "stream=codec_name,width,height,nb_read_frames:format=duration",
                                      "-of", "json", str(video)], text=True)
    decoded = json.loads(report)
    assert int(decoded["streams"][0]["nb_read_frames"]) > 0
    row = []
    times = []
    for i, stage in enumerate(record["stages"]):
        # Capture midway into the stage. The recording starts immediately
        # before initial boot; half a second keeps the first frame legible.
        current = stage["elapsedMs"] / 1000
        following = record["stages"][i + 1]["elapsedMs"] / 1000 if i < 5 else record["wallSeconds"] + .9
        at = round(.2 + (current + following) / 2, 2)
        file = WORK / f"{video.stem}-{i}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-i", str(video),
                        "-frames:v", "1", str(file)], check=True)
        row.append((file, stage["label"]))
        times.append(at)
    rows.append(row)
    reviews.append({"file": record["file"], "sampledVideoSeconds": times, **decoded})

sheet(FOLDER / "playback-contact.jpg", "Press playback  /  Collection A, Diagonal 1", rows, 208, 130)
(FOLDER / "decode.json").write_text(json.dumps(reviews, indent=2) + "\n", encoding="utf-8")
