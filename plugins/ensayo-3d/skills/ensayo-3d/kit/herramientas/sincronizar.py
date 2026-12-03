"""Convierte el plan de escenas (con tiempos escritos como palabras del audio) en el guion del video (en segundos).

Uso:
  python3 sincronizar.py plan.json transcripcion.json salida.json [guion.txt]

- transcripcion.json sale de transcribir.py (palabras con tiempos).
- guion.txt (opcional): el texto bien escrito. Corrige lo que el reconocedor oyó mal ("vano" → "bando")
  y deja la puntuación del guion en los subtítulos.

En el plan, cualquier tiempo puede ser:
  12.5                número: segundo exacto del audio
  "@palabra"          cuando empieza esa palabra (la primera vez desde el inicio de la escena)
  "@dos palabras"     cuando empieza esa frase
  "@palabra+0.4"      con ajuste en segundos (+ o -)
  "@fin:palabra"      cuando termina esa palabra
  "+1.2"              segundos después del inicio de la escena
Cada escena empieza en "desde" (frase con que arranca) y termina donde empieza la siguiente.
"""
import difflib
import json
import re
import sys
import unicodedata


def normal(s):
    s = unicodedata.normalize("NFD", str(s).lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9ñ]", "", s)


def corregir_con_guion(palabras, texto):
    """Pone las palabras del guion (bien escritas) sobre los tiempos del audio."""
    guion = texto.split()
    a = [normal(p["t"]) for p in palabras]
    b = [normal(w) for w in guion]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    out = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                out.append({**palabras[i1 + k], "t": guion[j1 + k]})
        elif op == "replace":
            # reparte las palabras del guion en el tiempo de las del audio
            ini, fin = palabras[i1]["ini"], palabras[i2 - 1]["fin"]
            n = j2 - j1
            largos = [max(1, len(normal(w))) for w in guion[j1:j2]]
            total = sum(largos)
            t = ini
            for w, l in zip(guion[j1:j2], largos):
                d = (fin - ini) * l / total
                out.append({"t": w, "ini": round(t, 3), "fin": round(t + d, 3)})
                t += d
            if n == 0:
                out.extend(palabras[i1:i2])
        elif op == "delete":
            # el audio dice algo que no está en el guion: se deja como lo oyó el reconocedor
            out.extend(palabras[i1:i2])
        elif op == "insert":
            # el guion tiene palabras que no se oyeron: se pegan a la anterior (sin tiempo propio)
            if out:
                ult = out[-1]
                for w in guion[j1:j2]:
                    out.append({"t": w, "ini": ult["fin"], "fin": ult["fin"] + 0.05})
    return out


class Tiempos:
    def __init__(self, palabras):
        self.p = palabras
        self.n = [normal(x["t"]) for x in palabras]

    def buscar(self, frase, desde=0.0, final=False):
        claves = [normal(w) for w in frase.split() if normal(w)]
        if not claves:
            raise ValueError(f"frase vacía: {frase!r}")
        mejor, mejor_puntos = None, 0
        for i in range(len(self.p)):
            if self.p[i]["ini"] < desde - 0.05:
                continue
            puntos = 0
            for k, c in enumerate(claves):
                if i + k >= len(self.n):
                    break
                r = difflib.SequenceMatcher(None, c, self.n[i + k]).ratio()
                puntos += r
            puntos /= len(claves)
            if puntos > mejor_puntos + 1e-9:
                mejor, mejor_puntos = i, puntos
            if puntos >= 0.999:
                break
        if mejor is None or mejor_puntos < 0.7:
            cerca = " ".join(x["t"] for x in self.p if x["ini"] >= desde)[:120]
            raise ValueError(f"no encontré «{frase}» después de {desde:.1f}s (lo que sigue: {cerca}…)")
        ult = mejor + len(claves) - 1
        return self.p[min(ult, len(self.p) - 1)]["fin"] if final else self.p[mejor]["ini"]

    def resolver(self, v, inicio_escena):
        if isinstance(v, (int, float)):
            return float(v)
        if not isinstance(v, str):
            return v
        v = v.strip()
        if re.fullmatch(r"\+\d+(\.\d+)?", v):
            return round(inicio_escena + float(v[1:]), 3)
        if v.startswith("@"):
            m = re.fullmatch(r"@(fin:)?(.+?)([+-]\d+(\.\d+)?)?", v)
            final, frase, ajuste = m.group(1), m.group(2), m.group(3)
            t = self.buscar(frase, inicio_escena, bool(final))
            return round(t + (float(ajuste) if ajuste else 0.0), 3)
        return v


CAMPOS_TIEMPO = {"aparece", "desaparece", "t0", "t1", "t", "sube", "cambios"}


def resolver_todo(obj, T, ini):
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if k in CAMPOS_TIEMPO:
                if isinstance(v, list):
                    out[k] = [T.resolver(x, ini) for x in v]
                elif isinstance(v, dict):
                    out[k] = resolver_todo(v, T, ini)
                else:
                    out[k] = T.resolver(v, ini)
            else:
                out[k] = resolver_todo(v, T, ini)
        return out
    if isinstance(obj, list):
        return [resolver_todo(x, T, ini) for x in obj]
    return obj


def main():
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    trans = json.load(open(sys.argv[2], encoding="utf-8"))
    palabras = trans["palabras"]
    if len(sys.argv) > 4:
        palabras = corregir_con_guion(palabras, open(sys.argv[4], encoding="utf-8").read())
    T = Tiempos(palabras)
    escenas = []
    previo = 0.0
    for k, e in enumerate(plan["escenas"]):
        if k == 0:
            ini = 0.0
        else:
            d = e.get("desde")
            ini = T.resolver(d, previo) if d is not None else previo
            if isinstance(d, str) and d.startswith("@") is False and not re.fullmatch(r"\+\d+(\.\d+)?", d):
                ini = T.buscar(d, previo)
        if ini < previo:
            raise ValueError(f"la escena {k + 1} empieza antes que la anterior ({ini:.2f} < {previo:.2f})")
        x = {kk: v for kk, v in e.items() if kk != "desde"}
        x = resolver_todo(x, T, ini)
        x["ini"] = round(ini, 3)
        escenas.append(x)
        previo = ini
    dur = palabras[-1]["fin"]
    for k, e in enumerate(escenas):
        e["fin"] = escenas[k + 1]["ini"] if k + 1 < len(escenas) else round(dur + 0.35, 3)
    salida = {
        "voz": plan.get("voz"),
        "palabras": palabras,
        "claves": plan.get("claves", []),
        "escenas": escenas,
        "marca": plan.get("marca"),
        "duracionVoz": round(dur, 3),
        "cierre": plan.get("cierre", 3 if plan.get("marca") else 0.5),
        "subtitulos": plan.get("subtitulos", "caja"),
    }
    json.dump(salida, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(escenas)} escenas, voz {dur:.1f} s")
    for k, e in enumerate(escenas):
        texto = " ".join(p["t"] for p in palabras if e["ini"] - 0.01 <= p["ini"] < e["fin"] - 0.01)
        print(f"  {k + 1:2d}. {e['ini']:6.2f}-{e['fin']:6.2f} [{e['mundo']}] {texto[:90]}")


if __name__ == "__main__":
    main()
