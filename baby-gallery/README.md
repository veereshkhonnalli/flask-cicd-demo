# Little Moments

A React baby photo album with local storage on the computer that runs it. It is separate from the repository's demo app and deployment workflows.

## Set up once

Open PowerShell from the repository and run (Node 20.19+ or 22.12+ and Python 3.11+ recommended):

```powershell
cd .\baby-gallery
python -m pip install -r requirements.txt
npm ci
npm run build
```

## Open on your phone and computer

1. Connect both devices to the same trusted home Wi-Fi. Run `ipconfig` on Windows and note your computer's **Wi-Fi IPv4 Address** (for example, `192.168.1.23`).
2. From `baby-gallery`, start the album using your actual Wi-Fi address:

   ```powershell
   python gallery.py --lan-ip 192.168.1.23 --port 8765
   ```

3. Open the printed URL on your phone and computer and sign in with the username and password shown in PowerShell. If Windows asks whether to allow incoming connections, allow **private networks only**. Do not forward the port on your router or use this over public Wi-Fi: the local connection uses HTTP and is not encrypted.
4. Tap **Add photos** and select one or more images. Refresh the album on the other device to see the new photos. Keep the computer awake and the server running while using the album. Press Ctrl+C to stop it.

To use the album only from the computer, run `python gallery.py` and open the printed loopback address instead. Both modes use the same folder.

Photos are saved in `baby-gallery\photos`, ignored by Git. Back up that folder to keep the album. The gallery accepts JPG, PNG, WebP and GIF up to 15 MB per photo and saves optimized JPEG copies with location metadata removed. GIFs are saved as still images. If your phone uses HEIC, export the photo as JPEG first.

Run the gallery checks from this directory with `python -m unittest gallery_checks`.
