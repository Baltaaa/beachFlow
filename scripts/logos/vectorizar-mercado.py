"""Logo PROVISORIO de Mercado Playa, vectorizado desde la foto de su bolsa.

Hasta que el local pase su original en vector (ver docs/pendientes.md).

Uso (venv local, fuera del repo):
    python3 -m venv /tmp/venv-logos
    /tmp/venv-logos/bin/pip install opencv-python-headless potracer numpy pillow
    /tmp/venv-logos/bin/python -I scripts/logos/vectorizar-mercado.py ~/Downloads/mercado-bolsa-logo.jpg

Pasos:
 1. Carga la foto con la rotación EXIF aplicada.
 2. Máscara del recuadro celeste (HSV) → contorno más grande → 4 vértices →
    corrección de perspectiva a un rectángulo derecho.
 3. Adentro, máscara del bordó (rojo dominante, G bajo), apertura morfológica
    y blur con re-umbral: conserva la textura de sello sin ruido.
 4. ×3 y trazado con potrace.
 5. Salidas en public/brand/mercadoplaya/: logo.svg (letras bordó sobre el
    recuadro celeste con esquinas redondeadas) y logo-mono.svg (solo letras,
    fill="currentColor"). Con --debug, las máscaras intermedias en la carpeta
    indicada.
"""

import argparse
import os
import sys

import cv2
import numpy as np
import potrace
from PIL import Image, ImageOps

CELESTE = "#A9D8EA"
BORDO = "#620B1E"
ESCALA = 3


def cargar(ruta):
    img = ImageOps.exif_transpose(Image.open(ruta)).convert("RGB")
    return cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)


def mascara_celeste(bgr):
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    # OpenCV: H en 0–179 (grados / 2). Celeste ~185–205° → 92–103.
    bajo = np.array([88, 35, 150])
    alto = np.array([108, 160, 255])
    m = cv2.inRange(hsv, bajo, alto)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    # Cerrar rellena las letras bordó que cortan el recuadro.
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k, iterations=3)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k)
    return m


def cuatro_vertices(mascara):
    contornos, _ = cv2.findContours(mascara, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contornos:
        sys.exit("No encontré el recuadro celeste: revisá los umbrales HSV.")
    c = max(contornos, key=cv2.contourArea)
    c = cv2.convexHull(c)
    perimetro = cv2.arcLength(c, True)
    for eps in (0.02, 0.03, 0.04, 0.05, 0.06):
        aprox = cv2.approxPolyDP(c, eps * perimetro, True)
        if len(aprox) == 4:
            return aprox.reshape(4, 2).astype(np.float32)
    # Esquinas redondeadas: si no da 4 vértices, el rectángulo mínimo.
    return cv2.boxPoints(cv2.minAreaRect(c)).astype(np.float32)


def ordenar(p):
    s = p.sum(axis=1)
    d = np.diff(p, axis=1).ravel()
    return np.array([p[np.argmin(s)], p[np.argmin(d)], p[np.argmax(s)], p[np.argmax(d)]], dtype=np.float32)


def enderezar(bgr, vertices):
    tl, tr, br, bl = ordenar(vertices)
    ancho = int(round((np.linalg.norm(tr - tl) + np.linalg.norm(br - bl)) / 2))
    alto = int(round((np.linalg.norm(bl - tl) + np.linalg.norm(br - tr)) / 2))
    destino = np.array([[0, 0], [ancho - 1, 0], [ancho - 1, alto - 1], [0, alto - 1]], dtype=np.float32)
    M = cv2.getPerspectiveTransform(np.array([tl, tr, br, bl]), destino)
    return cv2.warpPerspective(bgr, M, (ancho, alto), flags=cv2.INTER_CUBIC)


def sin_islas(m, area_min):
    """Saca las manchas blancas de menos de area_min px (sobre fondo negro)."""
    n, etiquetas, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    limpio = np.zeros_like(m)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] >= area_min:
            limpio[etiquetas == i] = 255
    return limpio


def mascara_bordo(recuadro, g_max, margen, cierre=7, area_min=30, hueco_max=450):
    b, g, r = [c.astype(np.int16) for c in cv2.split(recuadro)]
    m = ((r > g + 40) & (r > b + 15) & (g < g_max)).astype(np.uint8) * 255
    # Un margen chico adentro del borde: afuera queda la bolsa rayada.
    alto, ancho = m.shape
    mx, my = int(ancho * margen), int(alto * margen)
    m[:my, :] = 0
    m[-my:, :] = 0
    m[:, :mx] = 0
    m[:, -mx:] = 0
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k)
    # Grietas finas del sello (la "D" está muy gastada): se cierran.
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (cierre, cierre)))
    m = sin_islas(m, area_min)
    m = 255 - sin_islas(255 - m, hueco_max)
    # Blur + re-umbral: bordes suaves, se van los puntitos sueltos.
    m = cv2.GaussianBlur(m, (5, 5), 0)
    _, m = cv2.threshold(m, 110, 255, cv2.THRESH_BINARY)
    return m


def trazar(mascara, turdsize, alphamax, opttolerance):
    grande = cv2.resize(mascara, None, fx=ESCALA, fy=ESCALA, interpolation=cv2.INTER_CUBIC)
    grande = cv2.GaussianBlur(grande, (5, 5), 0)
    # potracer traza lo "oscuro" (valores bajos): las letras van en 0.
    bits = grande <= 127
    camino = potrace.Bitmap(bits).trace(
        turdsize=turdsize, alphamax=alphamax, opticurve=True, opttolerance=opttolerance
    )
    partes = []
    for curva in camino:
        x, y = curva.start_point.x, curva.start_point.y
        d = [f"M{x:.1f},{y:.1f}"]
        for s in curva:
            if s.is_corner:
                d.append(f"L{s.c.x:.1f},{s.c.y:.1f}L{s.end_point.x:.1f},{s.end_point.y:.1f}")
            else:
                d.append(
                    f"C{s.c1.x:.1f},{s.c1.y:.1f} {s.c2.x:.1f},{s.c2.y:.1f} {s.end_point.x:.1f},{s.end_point.y:.1f}"
                )
        d.append("Z")
        partes.append("".join(d))
    return " ".join(partes), grande.shape[1], grande.shape[0]


def escribir(destino, d, ancho, alto):
    radio = round(min(ancho, alto) * 0.06, 1)
    titulo = "Mercado Playa"
    color = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho} {alto}" role="img" aria-label="{titulo}">'
        f"<title>{titulo}</title>"
        f'<rect width="{ancho}" height="{alto}" rx="{radio}" fill="{CELESTE}"/>'
        f'<path fill="{BORDO}" fill-rule="evenodd" d="{d}"/></svg>\n'
    )
    mono = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho} {alto}" role="img" aria-label="{titulo}">'
        f"<title>{titulo}</title>"
        f'<path fill="currentColor" fill-rule="evenodd" d="{d}"/></svg>\n'
    )
    os.makedirs(destino, exist_ok=True)
    with open(os.path.join(destino, "logo.svg"), "w") as f:
        f.write(color)
    with open(os.path.join(destino, "logo-mono.svg"), "w") as f:
        f.write(mono)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("foto")
    a.add_argument("--destino", default="public/brand/mercadoplaya")
    a.add_argument("--debug", default=None, help="carpeta para las máscaras intermedias")
    a.add_argument("--g-max", type=int, default=110)
    a.add_argument("--margen", type=float, default=0.025)
    a.add_argument("--cierre", type=int, default=7, help="kernel del cierre (grietas)")
    a.add_argument("--area-min", type=int, default=30, help="manchas sueltas a sacar (px)")
    a.add_argument("--hueco-max", type=int, default=450, help="huecos internos a rellenar (px)")
    a.add_argument("--turdsize", type=int, default=40)
    a.add_argument("--alphamax", type=float, default=1.1)
    a.add_argument("--opttolerance", type=float, default=0.6)
    o = a.parse_args()

    bgr = cargar(o.foto)
    celeste = mascara_celeste(bgr)
    vertices = cuatro_vertices(celeste)
    recuadro = enderezar(bgr, vertices)
    bordo = mascara_bordo(recuadro, o.g_max, o.margen, o.cierre, o.area_min, o.hueco_max)
    if o.debug:
        os.makedirs(o.debug, exist_ok=True)
        marcado = bgr.copy()
        cv2.polylines(marcado, [ordenar(vertices).astype(np.int32)], True, (0, 0, 255), 6)
        cv2.imwrite(os.path.join(o.debug, "1-celeste.png"), celeste)
        cv2.imwrite(os.path.join(o.debug, "2-vertices.jpg"), marcado)
        cv2.imwrite(os.path.join(o.debug, "3-recuadro.jpg"), recuadro)
        cv2.imwrite(os.path.join(o.debug, "4-bordo.png"), bordo)

    d, ancho, alto = trazar(bordo, o.turdsize, o.alphamax, o.opttolerance)
    escribir(o.destino, d, ancho, alto)

    print(f"logo {ancho}x{alto} (proporción {ancho / alto:.4f}) → {o.destino}/logo.svg y logo-mono.svg")


if __name__ == "__main__":
    main()
