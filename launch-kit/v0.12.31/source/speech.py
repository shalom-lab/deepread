"""Generate spoken clips and word timings from the approved public narration."""
import asyncio
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import edge_tts
from edge_tts.constants import DEFAULT_VOICE

VOICES = {
    "zh-CN": ("zh-CN-YunyangNeural", "+7%", 3),
    "en": ("en-US-AndrewNeural", "+3%", 4),
}
STORY = json.loads(Path("source/story.json").read_text("utf-8"))


async def generate(lang, temp):
    voice, rate, column = VOICES[lang]
    if voice == DEFAULT_VOICE:
        raise ValueError(f"Choose a non-default voice for {lang}")
    folder = temp / lang
    folder.mkdir()
    segments = []
    for i, row in enumerate(STORY):
        line = row[column]
        spoken = line.replace("DeepRead", "Deep Reed" if lang == "en" else "Deep Read")
        mp3 = folder / f"{i}.mp3"
        for attempt in range(3):
            try:
                words = []
                tts = edge_tts.Communicate(spoken, voice=voice, rate=rate,
                                           pitch="+0Hz", boundary="WordBoundary")
                with mp3.open("wb") as stream:
                    async for event in tts.stream():
                        if event["type"] == "audio":
                            stream.write(event["data"])
                        elif event["type"] == "WordBoundary":
                            words.append([event["text"], event["offset"] / 1e7,
                                          (event["offset"] + event["duration"]) / 1e7])
                if not words or not mp3.stat().st_size:
                    raise ValueError("Missing voice data or timing events")
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp3,
                                "-ac", "1", "-ar", "48000", folder / f"{i}.wav"], check=True)
                break
            except Exception:
                if attempt == 2:
                    raise
                await asyncio.sleep(2 ** attempt)
        segments.append(dict(line=line, words=words))
        print(lang, i, words[-1][-1], flush=True)
    meta = dict(voice=voice, rate=rate, pitch="+0Hz", segments=segments)
    (folder / "timings.json").write_text(json.dumps(meta, ensure_ascii=False), "utf-8")


async def main():
    Path("build").mkdir(exist_ok=True)
    with TemporaryDirectory(dir="build") as tmp:
        temp = Path(tmp)
        await asyncio.gather(*(generate(lang, temp) for lang in VOICES))
        for lang in VOICES:
            dest = Path("source/audio") / lang
            dest.mkdir(parents=True, exist_ok=True)
            for file in (temp / lang).iterdir():
                if file.suffix in {".wav", ".json"}:
                    file.replace(dest / file.name)


if __name__ == "__main__":
    asyncio.run(main())
