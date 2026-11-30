#!/usr/bin/env python3
"""Small local-only server for Fretstream and its public Spotify configuration."""

import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HOST = "127.0.0.1"
PORT = int(os.environ.get("PORT", "8080"))


class FretstreamHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?", 1)[0] == "/api/config":
            payload = json.dumps({
                "spotifyClientId": os.environ.get("SPOTIFY_CLIENT_ID", ""),
                "redirectUri": f"http://{HOST}:{PORT}/",
            }).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    print(f"Fretstream: http://{HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), FretstreamHandler).serve_forever()
