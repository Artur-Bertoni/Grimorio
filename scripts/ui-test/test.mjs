import { fim } from './harness.mjs';
import quality from './areas/quality.mjs';
import campaigns from './areas/campaigns.mjs';
import campaignHome from './areas/campaign-home.mjs';
import cast from './areas/cast.mjs';
import table from './areas/table.mjs';
import sheets from './areas/sheets.mjs';
import library from './areas/library.mjs';
import session from './areas/session.mjs';
import settings from './areas/settings.mjs';
import shell from './areas/shell.mjs';
import map from './areas/map.mjs';
import system from './areas/system.mjs';
import guides from './areas/guides.mjs';
import site from './areas/site.mjs';
import social from './areas/social.mjs';
import install from './areas/install.mjs';
import visitor from './areas/visitor.mjs';
import schedule from './areas/schedule.mjs';
import moderation from './areas/moderation.mjs';
import languages from './areas/languages.mjs';

const AREAS = { quality, campaigns, campaignHome, cast, table, sheets, library, session, map, settings, system, social, install, visitor, schedule, moderation, languages, guides, site, shell };

const so = (process.env.AREAS || '').split(',').filter(Boolean);
for (const [nome, roda] of Object.entries(AREAS)) {
  if (so.length && !so.includes(nome)) continue;
  await roda(); // NOSONAR
}
await fim();
