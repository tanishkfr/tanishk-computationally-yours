import json
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parent
evidence = root / "evidence"
work = root / "work"

def encode(name, left, right):
    inputs = [str(work / f"motion-{index}" / "%04d.png") for index in (left, right)]
    output = evidence / name
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-framerate", "24", "-i", inputs[0], "-framerate", "24", "-i", inputs[1],
        "-filter_complex", "[0:v][1:v]hstack=inputs=2",
        "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", "-an", str(output),
    ], check=True)
    fields = "codec_name,width,height,r_frame_rate,duration,nb_frames,pix_fmt"
    probe = subprocess.run([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", f"stream={fields}", "-of", "json", str(output),
    ], check=True, capture_output=True, text=True)
    stream, = json.loads(probe.stdout)["streams"]
    assert (stream["width"], stream["height"]) == (840, 594)
    assert int(stream["nb_frames"]) == 192
    assert stream["r_frame_rate"] == "24/1"
    assert float(stream["duration"]) == 8.0
    return {"file": name, "left": left, "right": right, "bytes": output.stat().st_size, **stream}

results = [encode("motion.mp4", 0, 1), encode("motion-matched.mp4", 2, 0)]
(evidence / "motion-probe.json").write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
