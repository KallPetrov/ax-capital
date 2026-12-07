// JetHost cPanel "Setup Node.js App" startup file.
// The panel assigns a port via the PORT env variable; we forward it to
// `next start`. Set this file as the application startup file.
process.env.HOSTNAME = process.env.HOSTNAME || '0.0.0.0';
const port = process.env.PORT || 3000;
process.argv = [process.argv[0], 'next', 'start', '-p', String(port)];
require('next/dist/bin/next');
