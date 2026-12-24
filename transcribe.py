"""Local transcription: .venv/Scripts/python transcribe.py clip.mp4 [transcript.json]"""
import json
import sys

from faster_whisper import WhisperModel

src = sys.argv[1] if len(sys.argv) > 1 else "clip.mp4"
out = sys.argv[2] if len(sys.argv) > 2 else "transcript.json"
# ponytail: CPU int8 is quick enough for short clips; device="cuda" needs the CUDA libraries installed
model = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
# The prompt only sets the writing style: without it some clips come back with no capitals or punctuation.
segments, info = model.transcribe(src, word_timestamps=True, condition_on_previous_text=False, initial_prompt="Okay, let's begin. Here's what I think, and why.")

words, segs = [], []
for s in segments:
    segs.append({"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()})
    words += [{"start": round(w.start, 2), "end": round(w.end, 2), "word": w.word.strip(), "p": round(w.probability, 2)} for w in s.words]

assert words, "no speech found"
with open(out, "w", encoding="utf-8") as f:
    json.dump({"source": src, "language": info.language, "duration": info.duration, "segments": segs, "words": words}, f, indent=1, ensure_ascii=False)
for s in segs:
    print(f"{s['start']:6.2f}-{s['end']:6.2f}  {s['text']}")
print("\nWORDS:", " ".join(f"{w['word']}@{w['start']}" + (f"(?{w['p']})" if w["p"] < 0.5 else "") for w in words))
