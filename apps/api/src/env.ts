// Side-effect module: load env BEFORE any module that reads process.env at import
// time. Must be the first import in the server entrypoint. In prod, Doppler injects
// env directly, so a missing file here is expected and ignored.
for (const path of ['.env', '../../.env']) {
  try {
    process.loadEnvFile(path);
    break;
  } catch {
    // not present at this path — try the next
  }
}
