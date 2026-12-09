import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_ORIGIN = 'https://rawiswar.com';
const DEFAULT_TITLE = 'RAW IS WAR | Professional Wrestling History & Rivalry Archive';
const DEFAULT_DESCRIPTION =
  'Relive legendary professional wrestling rivalries, superstars, championship lineages, and arena events at rawiswar.com.';
const DEFAULT_IMAGE = '/images/arena-hero.svg';

function upsertMeta(selector, attrName, attrValue, content) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function toAbsoluteUrl(pathOrUrl = '') {
  if (!pathOrUrl) return `${SITE_ORIGIN}${DEFAULT_IMAGE}`;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl;
  return `${SITE_ORIGIN}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;
}

export default function SeoMeta({
  title,
  description = DEFAULT_DESCRIPTION,
  canonicalPath,
  ogImage = DEFAULT_IMAGE,
  ogType = 'website',
  noIndex = false,
  structuredData = null,
}) {
  const location = useLocation();

  useEffect(() => {
    const fullTitle = title ? `${title} | RAW IS WAR` : DEFAULT_TITLE;
    const cleanDesc = (description || DEFAULT_DESCRIPTION).trim();
    const resolvedPath = canonicalPath || location.pathname || '/';
    const canonicalUrl = `${SITE_ORIGIN}${resolvedPath === '/' ? '/' : resolvedPath.replace(/\/+$/, '')}`;
    const imageUrl = toAbsoluteUrl(ogImage);

    document.title = fullTitle;

    upsertMeta('meta[name="description"]', 'name', 'description', cleanDesc);
    upsertMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      noIndex ? 'noindex, nofollow' : 'index, follow'
    );

    upsertLink('canonical', canonicalUrl);

    // Open Graph
    upsertMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'RAW IS WAR');
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', ogType);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', cleanDesc);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', imageUrl);

    // Twitter Cards
    upsertMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', cleanDesc);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', imageUrl);

    // JSON-LD Structured Data
    const jsonLdPayload = structuredData || {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: fullTitle,
      description: cleanDesc,
      url: canonicalUrl,
      isPartOf: {
        '@type': 'WebSite',
        name: 'RAW IS WAR',
        url: SITE_ORIGIN,
      },
    };

    let script = document.getElementById('rawiswar-structured-data');
    if (!script) {
      script = document.createElement('script');
      script.id = 'rawiswar-structured-data';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(jsonLdPayload);
  }, [title, description, canonicalPath, ogImage, ogType, noIndex, structuredData, location.pathname]);

  return null;
}
