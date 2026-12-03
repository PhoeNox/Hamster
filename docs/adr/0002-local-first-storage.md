# Local-first storage in IndexedDB

All data lives on the device in IndexedDB (via Dexie); there is no backend.
Backup is a JSON export/import; synchronisation, if added later, will exchange a file on a WebDAV share such as Nextcloud rather than talk to a server of our own.
This keeps the app offline-capable, free to host and private, at the cost of no multi-device access until file sync exists.
