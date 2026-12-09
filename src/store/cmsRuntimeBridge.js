/**
 * Pure JavaScript bridge holding the latest published/preview CMS snapshot
 * so pure Node-testable modules (like VirtualFileSystem and portfolio commands)
 * can read live CMS data without importing TypeScript files directly.
 */
let currentCmsData = null;

export function setCmsRuntimeData(data) {
  currentCmsData = data || null;
}

export function getCmsRuntimeData() {
  return currentCmsData;
}
