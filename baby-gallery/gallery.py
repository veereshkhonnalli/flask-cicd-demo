import argparse
import ipaddress
import secrets
import warnings
from pathlib import Path
from uuid import UUID, uuid4

from flask import Flask, jsonify, request, send_from_directory
from PIL import Image, ImageOps
from werkzeug.serving import make_server

ROOT = Path(__file__).resolve().parent
MAX_BYTES = 15 * 1024 * 1024
FORMATS = ('JPEG', 'PNG', 'WEBP', 'GIF')


def create_app(photo_dir=ROOT / 'photos', password=None, host='127.0.0.1'):
    app = Flask(__name__, static_folder=ROOT / 'dist', static_url_path='/gallery-assets')
    app.config.update(MAX_CONTENT_LENGTH=MAX_BYTES + 65536,
                      TRUSTED_HOSTS=[host] + (['localhost'] if host == '127.0.0.1' else []))
    photo_dir = Path(photo_dir)

    @app.before_request
    def require_access():
        if password:
            auth = request.authorization
            if not (auth and auth.type == 'basic' and auth.username == 'gallery'
                    and secrets.compare_digest((auth.password or '').encode(), password.encode())):
                return 'Sign in to Little Moments.', 401, {'WWW-Authenticate': 'Basic realm="Little Moments", charset="UTF-8"'}
        if request.method == 'POST' and request.headers.get('X-Gallery-Upload') != '1':
            return {'error': 'Upload must come from the gallery.'}, 403

    @app.after_request
    def protect_photos(response):
        response.headers['Cache-Control'] = 'no-store'
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['Cross-Origin-Resource-Policy'] = 'same-origin'
        response.headers['X-Frame-Options'] = 'DENY'
        return response

    @app.errorhandler(413)
    def too_large(_error):
        return {'error': 'Choose a photo no larger than 15 MB.'}, 413

    @app.get('/')
    def index():
        return app.send_static_file('index.html')

    def photo_info(path):
        return {'id': path.stem, 'url': f'/photos/{UUID(path.stem)}.jpg', 'addedAt': path.stat().st_mtime}

    @app.get('/api/photos')
    def list_photos():
        photos = [photo_info(path) for path in photo_dir.glob('*.jpg') if path.is_file()]
        return jsonify(sorted(photos, key=lambda photo: photo['addedAt'], reverse=True))

    @app.post('/api/photos')
    def add_photo():
        upload = request.files.get('photo')
        if not upload:
            return {'error': 'Choose a photo first.'}, 400
        if upload.stream.seek(0, 2) > MAX_BYTES:
            return too_large(None)
        upload.stream.seek(0)
        try:
            with warnings.catch_warnings():
                warnings.simplefilter('error', Image.DecompressionBombWarning)
                with Image.open(upload.stream, formats=FORMATS) as source:
                    if source.width * source.height > 50_000_000:
                        return {'error': 'Choose a photo under 50 megapixels.'}, 400
                    photo = ImageOps.exif_transpose(source).convert('RGBA')
                    photo.thumbnail((2400, 2400))
            # Flatten transparency and omit the original metadata, including GPS.
            image = Image.new('RGB', photo.size, 'white')
            image.paste(photo, mask=photo.getchannel('A'))
        except (OSError, SyntaxError, ValueError, Image.DecompressionBombError, Image.DecompressionBombWarning):
            return {'error': 'Choose a valid JPG, PNG, WebP, or GIF photo.'}, 400

        photo_dir.mkdir(parents=True, exist_ok=True)
        path = photo_dir / f'{uuid4().hex}.jpg'
        temp = path.with_suffix('.tmp')
        try:
            image.save(temp, format='JPEG', quality=90)
            temp.replace(path)
        finally:
            temp.unlink(missing_ok=True)
        return photo_info(path), 201

    @app.get('/photos/<uuid:photo_id>.jpg')
    def photo(photo_id):
        return send_from_directory(photo_dir, f'{photo_id.hex}.jpg', mimetype='image/jpeg')

    return app


def main():
    parser = argparse.ArgumentParser(description='Run Little Moments locally.')
    parser.add_argument('--lan-ip', help='Your computer\'s private Wi-Fi IPv4 address')
    parser.add_argument('--port', type=int, default=0, help='Use a specific port instead of an available one')
    args = parser.parse_args()
    if not (ROOT / 'dist' / 'index.html').is_file():
        parser.exit(1, 'Build the gallery first with npm run build.\n')

    host, password = '127.0.0.1', None
    if args.lan_ip:
        try:
            addr = ipaddress.IPv4Address(args.lan_ip)
        except ValueError:
            parser.error('--lan-ip must be an IPv4 address.')
        private_ranges = ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16')
        if not any(addr in ipaddress.IPv4Network(network) for network in private_ranges):
            parser.error('--lan-ip must be a private Wi-Fi address.')
        host, password = str(addr), secrets.token_urlsafe(18)

    with make_server(host, args.port, create_app(password=password, host=host), threaded=True) as server:
        print(f'Open http://{host}:{server.server_port}/', flush=True)
        if password:
            print(f'Username: gallery\nPassword: {password}\nHTTP: use only on trusted home Wi-Fi.', flush=True)
        server.serve_forever()


if __name__ == '__main__':
    main()
