#!/usr/bin/env python3
"""Petit serveur pour générer les images des objets à partir des fichiers 3D (.stl).

Usage, depuis la racine du projet :
    python3 outils/rendu.py
puis ouvrir http://localhost:8766/outils/rendu.html dans Chrome.

La page calcule les rendus dans le navigateur et les renvoie ici ;
ce serveur les enregistre dans assets/produits/ (et rien ailleurs).
"""
import http.server
import os
import re
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(RACINE, "assets", "produits")
NOM_OK = re.compile(r"^[a-z0-9][a-z0-9_-]{0,60}\.(webp|png|json)$")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8766


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map,
                          **{".webp": "image/webp", ".stl": "model/stl"})

    def __init__(self, *a, **k):
        super().__init__(*a, directory=RACINE, **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        nom = self.path.rsplit("/", 1)[-1]
        if not self.path.startswith("/_enregistrer/") or not NOM_OK.match(nom):
            self.send_error(400, "nom de fichier refusé")
            return
        taille = int(self.headers.get("Content-Length", 0))
        if taille <= 0 or taille > 30 * 1024 * 1024:
            self.send_error(413, "taille refusée")
            return
        os.makedirs(SORTIE, exist_ok=True)
        with open(os.path.join(SORTIE, nom), "wb") as f:
            f.write(self.rfile.read(taille))
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        self.wfile.write(("ok %s %d octets\n" % (nom, taille)).encode())

    def log_message(self, fmt, *args):
        if self.command == "POST":
            super().log_message(fmt, *args)


if __name__ == "__main__":
    print("Rendu 3D : http://localhost:%d/outils/rendu.html  (Ctrl-C pour arrêter)" % PORT)
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
