// Test-only network adapter. Production never imports this file.
const original=globalThis.fetch;
globalThis.fetch=(url,options)=>{
 const value=String(url);
 return original(value.startsWith('https://test.supabase.co/')?value.replace('https://test.supabase.co',process.env.MOCK_SUPABASE_URL):url,options);
};
