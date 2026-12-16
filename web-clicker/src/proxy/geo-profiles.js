'use strict';

const COUNTRY_GEO_PROFILES = {
  US: {
    countryCode: 'US',
    countryName: 'United States',
    locale: 'en-US',
    acceptLanguage: 'en-US,en;q=0.9',
    timezones: [
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
    ],
  },
  IN: {
    countryCode: 'IN',
    countryName: 'India',
    locale: 'en-IN',
    acceptLanguage: 'en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7',
    timezones: ['Asia/Kolkata'],
  },
};

const DESKTOP_VIEWPORTS = [
  { width: 1920, height: 1080, isMobile: false, hasTouch: false, deviceScaleFactor: 1, label: 'desktop-1080p' },
  { width: 1536, height: 864, isMobile: false, hasTouch: false, deviceScaleFactor: 1.25, label: 'desktop-laptop' },
  { width: 1440, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 2, label: 'desktop-mac' },
  { width: 1366, height: 768, isMobile: false, hasTouch: false, deviceScaleFactor: 1, label: 'desktop-hd' },
  { width: 1280, height: 800, isMobile: false, hasTouch: false, deviceScaleFactor: 1, label: 'desktop-compact' },
];

const MOBILE_VIEWPORTS = [
  { width: 412, height: 915, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625, label: 'mobile-android' },
  { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3, label: 'mobile-ios' },
  { width: 360, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2, label: 'mobile-compact' },
];

/**
 * Pick a consistent geo + responsive viewport profile for a target country,
 * applying optional explicit environment/config overrides when provided.
 * @param {string} countryCode
 * @param {number} [index=0]
 * @param {'desktop'|'mobile'|'mixed'} [deviceMix='desktop']
 * @param {object} [overrides={}]
 */
function buildGeoProfile(countryCode, index = 0, deviceMix = 'desktop', overrides = {}) {
  const code = String(countryCode || 'US').toUpperCase();
  const base = COUNTRY_GEO_PROFILES[code] || COUNTRY_GEO_PROFILES.US;
  const tz = overrides.timezone || base.timezones[index % base.timezones.length];
  const locale = overrides.locale || base.locale;
  const acceptLanguage = overrides.locale
    ? `${overrides.locale},${overrides.locale.split('-')[0]};q=0.9,en;q=0.8`
    : base.acceptLanguage;

  let pool = DESKTOP_VIEWPORTS;
  if (deviceMix === 'mobile') {
    pool = MOBILE_VIEWPORTS;
  } else if (deviceMix === 'mixed') {
    pool = index % 3 === 2 ? MOBILE_VIEWPORTS : DESKTOP_VIEWPORTS;
  }
  const picked = pool[index % pool.length];
  const vpOverride = overrides.viewport && overrides.viewport.width && overrides.viewport.height
    ? overrides.viewport
    : null;

  return {
    countryCode: base.countryCode,
    countryName: base.countryName,
    locale,
    acceptLanguage,
    timezoneId: tz,
    deviceType: picked.isMobile ? 'mobile' : 'desktop',
    viewportLabel: vpOverride ? `custom-${vpOverride.width}x${vpOverride.height}` : picked.label,
    viewport: {
      width: vpOverride ? vpOverride.width : picked.width,
      height: vpOverride ? vpOverride.height : picked.height,
      isMobile: picked.isMobile,
      hasTouch: picked.hasTouch,
      deviceScaleFactor: picked.deviceScaleFactor,
    },
  };
}

module.exports = {
  COUNTRY_GEO_PROFILES,
  DESKTOP_VIEWPORTS,
  MOBILE_VIEWPORTS,
  buildGeoProfile,
};
