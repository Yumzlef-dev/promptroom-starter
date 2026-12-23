# Deployment and operations

1. Use Node.js 22+ and install the repository on a trusted host.
2. Generate a unique session secret with at least 32 random bytes. Store it in the hosting service's secret manager.
3. Set RELEASE_URL to the verified current release post. Optionally add FOLLOW_URL.
4. Keep your original catalog in private deployment storage. Set CATALOG_FILE if needed; never commit the file or a generated bundle containing private material.
5. Behind HTTPS set NODE_ENV=production, HOST=0.0.0.0, PORT as supplied by your platform and APP_ORIGIN to the exact public HTTPS origin. Forward the host header faithfully.
6. Start with npm start. Run npm run check before release.
7. Check a logged-out preview, an incorrect link, a successful unlock, a refresh, a mobile viewport, and a simulated expiry. Confirm cookies use Secure, HttpOnly and SameSite=Strict and catalog responses are not cached.
8. Add rate limits and normal application monitoring before large public launches. Never log cookie values, secrets or submitted URLs at unnecessary detail.

### Rotate a release

Update RELEASE_URL in deployment config and restart the service. A user with an expired pass must now enter the new link. Do not rewrite session expiry for a visiting user. Existing active sessions remain valid until their 24-hour expiry. Rotate SESSION_SECRET if you need to invalidate every pass.

### Backups and public repositories

Keep the private catalog and deployment configuration in your authorized private storage. Before publishing a new version, review git status and staged contents. Do not upload dotenv files, browser data, keys, private catalog files, or hosting exports. A public repository is a copyable, persistent distribution surface, not a backup for confidential content.
