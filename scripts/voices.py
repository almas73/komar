"""Render the game's dialogue once, outside the browser."""
import json
import os
from pathlib import Path
import subprocess
import sys
import venv
import wave

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "src" / "audio"
CACHE = ROOT / ".voices"
MODEL = "v5_5_ru.pt"
URL = "https://models.silero.ai/models/tts/ru/" + MODEL
RATE = 24000


def bootstrap():
    python = CACHE / "bin" / "python"
    if not python.exists():
        venv.create(CACHE, with_pip=True)
    if not (CACHE / "ready").exists():
        subprocess.run([str(python), "-m", "pip", "install", "torch>=2.6,<3",
                        "numpy", "omegaconf"], check=True)
        (CACHE / "ready").touch()
    os.execv(str(python), [str(python), str(Path(__file__).resolve()), *sys.argv[1:]])


def render(speaker, only=None):
    import torch
    torch.set_num_threads(4)
    path = CACHE / MODEL
    if not path.is_file():
        torch.hub.download_url_to_file(URL, str(path))
    model = torch.package.PackageImporter(str(path)).load_pickle("tts_models", "model")
    model.to(torch.device("cpu"))
    lines = json.loads((ASSETS / "lines.json").read_text(encoding="utf-8"))
    generated = ASSETS / "generated"
    generated.mkdir(exist_ok=True)
    with torch.inference_mode():
        pianist = lines["bite"] + lines["practice"] + [lines["fall"]]
        for entry in pianist + lines["hoodieBite"]:
            hoodie = entry in lines["hoodieBite"]
            if only == "hoodie" and not hoodie:
                continue
            if only and only != "hoodie" and entry["id"] != only:
                continue
            audio = model.apply_tts(text=entry["stress"], speaker="aidar" if hoodie else speaker, sample_rate=RATE,
                                    put_accent=False, put_yo=False).detach().cpu().flatten()
            # Leave a short tail and remove long pauses from the model output.
            peak = float(audio.abs().max())
            if not 0.0001 < peak < float("inf"):
                raise ValueError("No usable audio for " + entry["id"])
            active = (audio.abs() > peak * .003).nonzero().flatten()
            audio = audio[max(0, int(active[0])-720):int(active[-1])+2400]
            fade = min(160, len(audio)//2)
            audio[:fade] *= torch.linspace(0, 1, fade)
            audio[-fade:] *= torch.linspace(1, 0, fade)
            pcm = (audio * (22500 / peak)).round().to(torch.int16)
            filename = entry["id"] + ".wav"
            temp = CACHE / filename
            with wave.open(str(temp), "wb") as out:
                out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
                out.writeframes(pcm.numpy().astype("<i2").tobytes())
            temp.replace(generated / filename)
            print(filename, entry["text"], flush=True)


if __name__ == "__main__":
    if Path(sys.prefix) != CACHE:
        bootstrap()
    render(sys.argv[1] if len(sys.argv) > 1 else "eugene", sys.argv[2] if len(sys.argv) > 2 else None)
