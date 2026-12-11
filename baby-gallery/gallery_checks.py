import io
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from gallery import create_app


class GalleryChecks(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.photos = Path(self.directory.name) / 'photos'
        self.client = create_app(self.photos).test_client()

    def upload(self, image, client=None):
        return (client or self.client).post('/api/photos', data={'photo': (image, 'phone.jpg')},
                                            headers={'X-Gallery-Upload': '1'})

    def test_upload_is_visible_to_a_new_app_instance_and_metadata_is_removed(self):
        original = io.BytesIO()
        image = Image.new('RGB', (4, 7), 'pink')
        exif = Image.Exif()
        exif[274] = 6
        exif[270] = 'private description'
        image.save(original, 'JPEG', exif=exif)
        original.seek(0)
        uploaded = self.upload(original)
        self.assertEqual(uploaded.status_code, 201)
        other_device = create_app(self.photos).test_client()
        self.assertEqual(other_device.get('/api/photos').json, [uploaded.json])
        with other_device.get(uploaded.json['url']) as response:
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.mimetype, 'image/jpeg')
            with Image.open(io.BytesIO(response.data)) as saved:
                self.assertEqual(saved.size, (7, 4))
                self.assertFalse(saved.getexif())

    def test_non_images_are_rejected(self):
        self.assertEqual(self.upload(io.BytesIO(b'not an image')).status_code, 400)
        self.assertEqual(self.client.get('/api/photos').json, [])

    def test_lan_album_requires_sign_in_and_upload_header(self):
        client = create_app(self.photos, password='example', host='192.168.1.23').test_client()
        base = 'http://192.168.1.23'
        self.assertEqual(client.get('/api/photos', base_url=base).status_code, 401)
        headers = {'Authorization': 'Basic Z2FsbGVyeTpleGFtcGxl'}
        self.assertEqual(client.get('/api/photos', base_url=base, headers=headers).json, [])
        self.assertEqual(client.post('/api/photos', base_url=base, headers=headers).status_code, 403)
