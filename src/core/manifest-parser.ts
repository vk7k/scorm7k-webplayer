// SCORM Manifest Parser (imsmanifest.xml)
import type {
  ScormManifest,
  ScormManifestItem,
  ScormManifestOrganization,
  ScormVersion
} from '../types/scorm';

export class ManifestParser {
  static parse(xmlString: string): ScormManifest {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, 'application/xml');

    const parserError = doc.querySelector('parsererror');
    if (parserError) {
      throw new Error(`XML parsing error: ${parserError.textContent}`);
    }

    // 1. Detect Version
    let schemaVersion = '';
    let version: ScormVersion = '1.2';

    const schemaVersionNode = doc.querySelector('metadata > schemaversion') || doc.querySelector('schemaversion');
    if (schemaVersionNode && schemaVersionNode.textContent) {
      schemaVersion = schemaVersionNode.textContent.trim();
    }

    const manifestNode = doc.querySelector('manifest');
    const manifestXmlns = manifestNode ? manifestNode.getAttribute('xmlns') || '' : '';
    const adlcpXmlns = manifestNode ? manifestNode.getAttribute('xmlns:adlcp') || '' : '';

    if (
      schemaVersion.includes('2004') ||
      schemaVersion.includes('1.3') ||
      schemaVersion.includes('CAM 1.3') ||
      adlcpXmlns.includes('v1p3') ||
      adlcpXmlns.includes('2004') ||
      manifestXmlns.includes('2004')
    ) {
      version = '2004';
    } else if (
      schemaVersion.includes('1.2') ||
      adlcpXmlns.includes('v1p2') ||
      adlcpXmlns.includes('rootv1p2')
    ) {
      version = '1.2';
    }

    // 2. Parse Resources
    const resources: Record<string, { href: string; type: string; scormType: 'sco' | 'asset' }> = {};
    const resourceNodes = doc.querySelectorAll('resources > resource');
    let firstResourceHref = '';

    resourceNodes.forEach((node) => {
      const id = node.getAttribute('identifier') || '';
      const href = node.getAttribute('href') || '';
      const type = node.getAttribute('type') || 'webcontent';
      const scormTypeAttr = node.getAttribute('adlcp:scormtype') || node.getAttribute('scormtype') || 'sco';
      const scormType = scormTypeAttr.toLowerCase() === 'asset' ? 'asset' : 'sco';

      if (id && href) {
        resources[id] = { href, type, scormType };
        if (!firstResourceHref && (href.endsWith('.html') || href.endsWith('.htm') || href.includes('.'))) {
          firstResourceHref = href;
        }
      }
    });

    // 3. Parse Organizations and Items
    const organizations: ScormManifestOrganization[] = [];
    const orgsContainer = doc.querySelector('organizations');
    const defaultOrgId = orgsContainer ? orgsContainer.getAttribute('default') || '' : '';
    const orgNodes = doc.querySelectorAll('organizations > organization');

    let manifestTitle = '';

    orgNodes.forEach((orgNode) => {
      const orgId = orgNode.getAttribute('identifier') || '';
      const titleNode = orgNode.querySelector(':scope > title');
      const orgTitle = titleNode ? titleNode.textContent?.trim() || 'Untitled Course' : 'Untitled Course';

      if (!manifestTitle) {
        manifestTitle = orgTitle;
      }

      const items: ScormManifestItem[] = [];
      const itemNodes = orgNode.querySelectorAll(':scope > item');
      
      itemNodes.forEach((itemNode) => {
        const parsedItem = this.parseItem(itemNode, resources);
        if (parsedItem) {
          items.push(parsedItem);
        }
      });

      organizations.push({
        identifier: orgId,
        title: orgTitle,
        items
      });
    });

    // Determine default launch URL
    let defaultLaunchUrl = '';

    // Strategy 1: Default Organization's first item
    const activeOrg = organizations.find((o) => o.identifier === defaultOrgId) || organizations[0];
    if (activeOrg && activeOrg.items.length > 0) {
      defaultLaunchUrl = this.findFirstLaunchableItemHref(activeOrg.items);
    }

    // Strategy 2: First resource href
    if (!defaultLaunchUrl && firstResourceHref) {
      defaultLaunchUrl = firstResourceHref;
    }

    return {
      version,
      schemaVersion: schemaVersion || (version === '2004' ? '2004 3rd Edition' : '1.2'),
      title: manifestTitle || 'SCORM Course',
      defaultOrganizationId: defaultOrgId,
      organizations,
      resources,
      defaultLaunchUrl
    };
  }

  private static parseItem(
    itemNode: Element,
    resources: Record<string, { href: string; type: string; scormType: 'sco' | 'asset' }>
  ): ScormManifestItem {
    const id = itemNode.getAttribute('identifier') || `item_${Math.random().toString(36).substring(2, 7)}`;
    const identifierref = itemNode.getAttribute('identifierref') || undefined;
    const parameters = itemNode.getAttribute('parameters') || undefined;
    
    const titleNode = itemNode.querySelector(':scope > title');
    const title = titleNode?.textContent?.trim() || 'Untitled Section';

    let href: string | undefined;
    let scormType: 'sco' | 'asset' | undefined;

    if (identifierref && resources[identifierref]) {
      href = resources[identifierref].href;
      scormType = resources[identifierref].scormType;
      if (parameters) {
        href += (href.includes('?') ? '&' : '?') + parameters;
      }
    }

    const children: ScormManifestItem[] = [];
    const childItemNodes = itemNode.querySelectorAll(':scope > item');
    childItemNodes.forEach((childNode) => {
      children.push(this.parseItem(childNode, resources));
    });

    return {
      identifier: id,
      identifierref,
      title,
      href,
      scormType,
      parameters,
      children
    };
  }

  private static findFirstLaunchableItemHref(items: ScormManifestItem[]): string {
    for (const item of items) {
      if (item.href) {
        return item.href;
      }
      if (item.children && item.children.length > 0) {
        const childHref = this.findFirstLaunchableItemHref(item.children);
        if (childHref) return childHref;
      }
    }
    return '';
  }
}
