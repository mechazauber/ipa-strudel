#!/usr/bin/env python3
"""CORS-enabled static server for the IPA Strudel pack (local verification only)."""
import http.server, socketserver, os, sys

ROOT = '/sandbox/ipa-strudel'
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8791

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, *a): pass

class S(socketserver.ThreadingTCPServer):
    allow_reuse_address = True

with S(('127.0.0.1', PORT), H) as httpd:
    print(f'serving {ROOT} on {PORT}', flush=True)
    httpd.serve_forever()