import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}
if (isProd && !process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI must be set in production');
}

export const env = {
  isProd,
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Public site + admin app origins allowed by CORS
  clientOrigins: (process.env.CLIENT_ORIGINS || 'http://localhost:3000,http://localhost:3001')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  publicApiUrl: process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 4000}`,
  // Static public site rebuild trigger (Render deploy hook). Empty = disabled.
  siteDeployHook: process.env.SITE_DEPLOY_HOOK_URL || '',
  rebuildDebounceMs: Number(process.env.REBUILD_DEBOUNCE_MS || 30000),
  cloudinary: {
    // Preferred: the single CLOUDINARY_URL (cloudinary://key:secret@cloud). The SDK reads it itself.
    url: process.env.CLOUDINARY_URL || '',
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'AHFID Website <no-reply@ahfid.org>',
    // Where enquiry notifications are delivered
    notifyTo: process.env.ENQUIRY_NOTIFY_TO || 'info@ahfid.org',
  },
  // Microsoft Graph app-only mail (client credentials). Needs the Mail.Send application permission, admin-consented.
  // Used in preference to SMTP when all four values are set. Graph always sends as `sender`, so MAIL_FROM is not used.
  graph: {
    // MS_* names are accepted as aliases (the same values under the names the Azure app registration uses).
    tenantId: process.env.GRAPH_TENANT_ID || process.env.MS_TENANT_ID || '',
    clientId: process.env.GRAPH_CLIENT_ID || process.env.MS_CLIENT_ID || '',
    clientSecret: process.env.GRAPH_CLIENT_SECRET || process.env.MS_CLIENT_SECRET || '',
    sender: process.env.GRAPH_SENDER || process.env.MS_SENDER || '',
  },
  seedAdmin: {
    email: process.env.SEED_ADMIN_EMAIL || 'admin@ahfid.local',
    password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!2026',
    name: process.env.SEED_ADMIN_NAME || 'Site Administrator',
  },
};
