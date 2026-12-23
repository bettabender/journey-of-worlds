"""Read one public audio track into stdout. No arbitrary URLs, plugins or files."""
import hashlib
import pathlib
import re
import sys
import urllib.parse
import urllib.request

MAX = 32 * 1024 * 1024
CHUNK = 8 * 1024 * 1024
DIGEST = '76b13e5485f34841bf10807be1103bb9d8e0551c0aef9aedbfd0e8eb69d9d974'

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def main(key):
    if not re.fullmatch(r'[A-Za-z0-9_-]{11}', key):
        return 2
    wheel = pathlib.Path(__file__).with_name('yt-dlp.whl')
    if hashlib.sha256(wheel.read_bytes()).hexdigest() != DIGEST:
        return 3
    sys.path.insert(0, str(wheel))
    import yt_dlp
    with yt_dlp.YoutubeDL(dict(quiet=True, no_warnings=True, cachedir=False, noplaylist=True,
                              js_runtimes={}, remote_components=set(), socket_timeout=5,
                              retries=0, extractor_retries=0, allowed_extractors=['youtube'],
                              format='bestaudio[protocol=https]')) as client:
        v = client.extract_info('https://www.youtube.com/watch?v='+key, download=False)
    duration = v.get('duration') or 0
    if (v['id'] != key or v.get('is_live') or v.get('age_limit', 0) >= 18
            or v.get('availability') not in ('public', 'unlisted', None)
            or not 1 <= duration <= 1800):
        return 4
    formats = {f['format_id']: f for f in v['formats'] if f.get('protocol') == 'https'
               and not f.get('has_drm') and f.get('vcodec') == 'none'
               and 0 < (f.get('filesize') or 0) <= MAX}
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    for fmt in ('140','251','250','139'):
        f = formats.get(fmt)
        if not f:
            continue
        url = urllib.parse.urlsplit(f['url'])
        if url.scheme != 'https' or not re.fullmatch(r'[a-z0-9.-]+\.googlevideo\.com', url.netloc):
            continue
        try:
            # YouTube подвисает на одном запросе больше ~10 МБ, поэтому качаем кусками по 8 МБ.
            raw, size, bad = b'', f['filesize'], False
            while len(raw) < size and not bad:
                end = min(size, len(raw) + CHUNK) - 1
                request = urllib.request.Request(f['url'], headers={'Range': 'bytes=%d-%d' % (len(raw), end)})
                for attempt in (0, 1):  # один повтор куска при сетевом сбое
                    try:
                        with opener.open(request,timeout=5) as r:
                            if r.status not in (200,206) or r.headers.get_content_type() not in ('audio/mp4','audio/webm'):
                                bad = True
                                part = b''
                            else:
                                part = r.read(end - len(raw) + 2)
                        break
                    except OSError:
                        if attempt:
                            raise
                if not part or len(raw) + len(part) > end + 1:
                    bad = True
                raw += part
            if bad or len(raw) != f['filesize']:
                continue
            if raw[4:8] != b'ftyp' and raw[:4] != b'\x1aE\xdf\xa3':
                continue
            sys.stdout.buffer.write(int(duration*1000).to_bytes(4, 'big') + raw)
            return 0
        except (OSError, ValueError):
            continue
    return 5

if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
