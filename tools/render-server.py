"""Art pipeline helper (developer only). Serves this folder and saves the pictures that
tools/studio.html renders into app1-mix-up/img.
Run:  python tools/render-server.py   then open http://127.0.0.1:5191/tools/studio.html"""
import base64
import http.server
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        data = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        name = re.fullmatch(r'/save/([a-z0-9-]+\.(?:webp|jpg))', self.path)
        if not name or self.headers.get('Origin') != 'http://127.0.0.1:5191':
            self.send_error(400)
            return
        with open(os.path.join(ROOT, 'app1-mix-up', 'img', name.group(1)), 'wb') as f:
            f.write(base64.b64decode(data.split(b',', 1)[1]))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'ok')

    def log_message(self, *a):
        pass


http.server.ThreadingHTTPServer(('127.0.0.1', 5191), Handler).serve_forever()
