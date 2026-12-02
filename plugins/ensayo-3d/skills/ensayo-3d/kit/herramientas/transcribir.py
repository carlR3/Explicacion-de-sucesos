"""Transcribe un audio en español con tiempos por palabra (Parakeet TDT v3 de NVIDIA, vía sherpa-onnx, sin internet).
Uso: python3 transcribir.py audio.(mp3|wav|mp4) salida.json [carpeta_del_modelo]
Salida: {"texto": "...", "palabras": [{"t": "palabra", "ini": s, "fin": s}, ...]}"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
import sherpa_onnx

entrada, salida = sys.argv[1], sys.argv[2]
modelo = sys.argv[3] if len(sys.argv) > 3 else os.path.expanduser("~/modelos/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8")

wav = tempfile.mktemp(suffix=".wav")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", entrada, "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav], check=True)
with wave.open(wav) as w:
    sr = w.getframerate()
    audio = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
os.remove(wav)

rec = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=f"{modelo}/encoder.int8.onnx", decoder=f"{modelo}/decoder.int8.onnx", joiner=f"{modelo}/joiner.int8.onnx",
    tokens=f"{modelo}/tokens.txt", model_type="nemo_transducer", num_threads=os.cpu_count() or 2)

# trozos de ~20 s cortados en silencios (el modelo trabaja mejor con trozos cortos)
def cortes(a, sr, largo=20.0):
    marco = int(sr * 0.02)
    energia = np.array([np.sqrt(np.mean(a[i:i + marco] ** 2)) for i in range(0, len(a) - marco, marco)])
    umbral = max(0.01, np.percentile(energia, 20) * 2)
    puntos, ini = [], 0
    while ini < len(a):
        fin = ini + int(largo * sr)
        if fin >= len(a):
            puntos.append((ini, len(a)))
            break
        # el silencio más cercano después de los 14 s del trozo
        desde, hasta = (ini + int(14 * sr)) // marco, min(len(energia), fin // marco)
        tramo = energia[desde:hasta]
        corte = (desde + int(np.argmin(tramo))) * marco if len(tramo) else fin
        puntos.append((ini, corte))
        ini = corte
    return puntos

palabras = []
for a, b in cortes(audio, sr):
    s = rec.create_stream()
    s.accept_waveform(sr, audio[a:b])
    rec.decode_stream(s)
    r = s.result
    off = a / sr
    actual = None
    for tok, t in zip(r.tokens, r.timestamps):
        if tok.startswith("▁") or tok.startswith(" ") or actual is None:
            if actual:
                palabras.append(actual)
            actual = {"t": tok.lstrip("▁ "), "ini": round(off + t, 3), "fin": round(off + t + 0.08, 3)}
        else:
            actual["t"] += tok
            actual["fin"] = round(off + t + 0.08, 3)
    if actual:
        palabras.append(actual)
palabras = [p for p in palabras if p["t"].strip()]
for i, p in enumerate(palabras[:-1]):  # cada palabra dura hasta que empieza la siguiente (si están pegadas)
    sig = palabras[i + 1]["ini"]
    if sig - p["fin"] < 0.25:
        p["fin"] = round(sig, 3)
json.dump({"texto": " ".join(p["t"] for p in palabras), "palabras": palabras}, open(salida, "w"), ensure_ascii=False, indent=0)
print(" ".join(p["t"] for p in palabras))
