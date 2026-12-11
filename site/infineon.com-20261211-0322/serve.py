#!/usr/bin/env python3
"""Serve this folder locally, on a port that is genuinely free."""
import functools
import http.server
import os
import socket
import sys
import urllib.parse
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))
FIRST_PORT = 8777
ATTEMPTS = 40


def taken(port):
    """True if something already answers on this port.

    Asked by connecting, not by binding: on Windows a second bind to a busy
    loopback port can succeed while the first listener keeps serving, which is
    how a capture ends up showing an entirely different website.
    """
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.settimeout(0.25)
        return probe.connect_ex(("127.0.0.1", port)) == 0


class Server(http.server.ThreadingHTTPServer):
    # Never inherit a port somebody else is using.
    allow_reuse_address = False


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        """Turn a request into a file on disk, allowing for two things a plain
        static server gets wrong about a captured site."""
        parsed = urllib.parse.urlsplit(path)
        route = parsed.path

        # 1. Next.js resizes images on ITS server. The page asks for
        #    /_next/image?url=%2Flogo.png&w=640 and a real deployment makes
        #    that picture on demand; a folder cannot. Serve the original file
        #    the url= parameter names, at its natural size.
        if route.rstrip("/").endswith("/_next/image"):
            wanted = urllib.parse.parse_qs(parsed.query).get("url", [""])[0]
            wanted = urllib.parse.unquote(wanted)
            if wanted and not wanted.startswith(("http://", "https://")):
                route = wanted if wanted.startswith("/") else "/" + wanted

        local = super().translate_path(route)
        if os.path.exists(local):
            return local

        # 2. A file fetched with a query string is saved under a tagged name:
        #    page-33beb1af.js becomes page-33beb1af~q0n2459c.js. References are
        #    normally rewritten to match, but if any reference is missed the
        #    file is right there under its twin. Serving it beats a 404 that
        #    takes a whole page down with it.
        twin = self._query_twin(local)
        return twin or local

    @staticmethod
    def _query_twin(local):
        folder, name = os.path.split(local)
        if not name or not os.path.isdir(folder):
            return None
        stem, ext = os.path.splitext(name)
        if "~q" in stem:
            return None
        try:
            entries = os.listdir(folder)
        except OSError:
            return None
        for candidate in entries:
            c_stem, c_ext = os.path.splitext(candidate)
            if c_ext == ext and c_stem.startswith(stem + "~q"):
                return os.path.join(folder, candidate)
        return None

    def do_GET(self):
        """Send links to pages that were never captured to the live site.

        The capture holds about a thousand pages, but its menus link to many
        more. Only real page visits are forwarded; scripts, images and API
        calls still get an honest 404.
        """
        parts = urllib.parse.urlsplit(self.path)
        route = parts.path
        visiting = self.headers.get("Sec-Fetch-Dest") == "document"
        if visiting and route.startswith("/") and not route.startswith(("//", "/_ext/")):
            target = self.translate_path(self.path)
            if not (os.path.isfile(target) or os.path.isfile(os.path.join(target, "index.html"))):
                self.send_response(302)
                self.send_header("Location", "https://www.infineon.com" + route.rstrip("/") + ("?" + parts.query if parts.query else ""))
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
        super().do_GET()

    def do_POST(self):
        """Absorb analytics beacons.

        A static server answers 501 to a POST, so a page that reports usage
        logs a console error on every single load. Swallowing them keeps the
        console honest about real problems. Nothing is kept or forwarded -
        there is nowhere for it to go.
        """
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length > 0:
            self.rfile.read(length)
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def end_headers(self):
        # A capture is edited and reloaded; a cached copy hides every change.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def guess_type(self, path):
        kind = super().guess_type(path)
        if kind in ("text/html", "text/css", "application/javascript", "text/javascript"):
            return kind + "; charset=utf-8"
        return kind

    def log_message(self, fmt, *args):
        # Only failures are worth the noise.
        if args and str(args[1]).startswith(("4", "5")):
            sys.stderr.write("  %s %s\n" % (args[1], args[0]))


def main():
    port = None
    for candidate in range(FIRST_PORT, FIRST_PORT + ATTEMPTS):
        if not taken(candidate):
            port = candidate
            break
    if port is None:
        sys.exit("No free port between %d and %d." % (FIRST_PORT, FIRST_PORT + ATTEMPTS))
    if port != FIRST_PORT:
        print("Port %d was busy, using %d instead." % (FIRST_PORT, port), flush=True)

    url = "http://127.0.0.1:%d/" % port
    handler = functools.partial(Handler, directory=ROOT)
    try:
        httpd = Server(("127.0.0.1", port), handler)
    except OSError as err:
        sys.exit("Could not start on port %d: %s" % (port, err))

    print("Serving this capture at %s" % url, flush=True)
    print("Press Ctrl+C to stop.", flush=True)
    webbrowser.open(url)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
