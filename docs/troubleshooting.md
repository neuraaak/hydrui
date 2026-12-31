# Troubleshooting

## The connection to hydrus fails

Open the client API address, for example <https://localhost:45869>, in the same browser:

- **The page does not load**: check that the client API service is enabled, that it allows non-local connections, and that no firewall blocks the port.
- **The browser shows a security warning**: accept it once. Tucana cannot get past it for you, and fails without a clear message until you do.
- **The error is cryptic**: the scheme may be wrong. Try `http://` instead of `https://`, or the reverse.
- **The page loads but Tucana does not connect**: in client-only mode, enable the CORS headers in the hydrus service, and check the API key.

A page served over HTTPS cannot call an HTTP address without a change in the browser settings. Use HTTPS on both sides, or [server mode](./self-hosting.md#choose-a-mode).

## The page is blank or keeps crashing

Clear the site data of Tucana in the browser. This also removes the settings, the virtual pages and, in client-only mode, the saved API key.

## Known limitations

- **hydrus pages**: Tucana cannot create or close them, nor remove files from them, because the client API does not allow it. It opens virtual pages of its own instead.
- **Virtual pages** exist only in the browser. They are lost when its site data is cleared.
- **Page contents** can be out of date, mostly after a change made in hydrus itself.
- **Uploads to a page** take several API calls. A file can end up in hydrus but not in the page if the browser is interrupted.
- **Subscriptions**: Tucana shows their notifications, but cannot start a gap downloader.
- **Tagging models**: in server mode, the page cannot download them. Install them from a file in the settings.
