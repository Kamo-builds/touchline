const portIndex=process.argv.indexOf('--port');
process.env.PORT=(portIndex>=0?process.argv[portIndex+1]:undefined)||process.env.PORT||'4173';
process.env.HOST=process.env.HOST||'127.0.0.1';
process.env.APP_ORIGIN=process.env.APP_ORIGIN||`http://localhost:${process.env.PORT}`;
await import('../start.mjs');
