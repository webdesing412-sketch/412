import { useEffect } from 'react';
import type { Propiedad } from '../types/domain';

interface SeoMetaOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  jsonLd?: Record<string, unknown> | null;
}

export function usePageSeo({
  title,
  description,
  canonicalPath,
  jsonLd = null,
}: SeoMetaOptions): void {
  useEffect(() => {
    document.title = title;

    const updateMeta = (selector: string, attr: string, value: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        if (selector.includes('property=')) {
          const propName = selector.match(/property="([^"]+)"/)?.[1];
          if (propName) el.setAttribute('property', propName);
        } else if (selector.includes('name=')) {
          const metaName = selector.match(/name="([^"]+)"/)?.[1];
          if (metaName) el.setAttribute('name', metaName);
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    updateMeta('meta[name="description"]', 'content', description);
    updateMeta('meta[property="og:title"]', 'content', title);
    updateMeta('meta[property="og:description"]', 'content', description);
    updateMeta('meta[name="twitter:title"]', 'content', title);
    updateMeta('meta[name="twitter:description"]', 'content', description);

    const canonicalUrl =
      window.location.origin + (canonicalPath ?? window.location.pathname);
    updateMeta('meta[property="og:url"]', 'content', canonicalUrl);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    const existingScript = document.getElementById('dynamic-listing-jsonld');
    if (existingScript) {
      existingScript.remove();
    }

    if (jsonLd) {
      const script = document.createElement('script');
      script.id = 'dynamic-listing-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, canonicalPath, jsonLd]);
}

export function buildPropertyJsonLd(
  propiedad: Propiedad,
  brandName: string,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: propiedad.titulo,
    description: propiedad.descripcion,
    url: `${window.location.origin}/inmueble/${propiedad.slug}`,
    datePosted: propiedad.fechaCaptacion || undefined,
    offers: {
      '@type': 'Offer',
      price: propiedad.precio,
      priceCurrency: 'COP',
      availability:
        propiedad.estadoComercial === 'disponible'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: propiedad.municipio,
      addressRegion: propiedad.departamento,
      addressCountry: 'CO',
    },
    broker: {
      '@type': 'RealEstateAgent',
      name: brandName,
    },
  };
}
