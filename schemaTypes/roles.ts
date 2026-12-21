// schemaTypes/roles.ts
//
// Studio roles for the curator workflow (docs/kuratorbord-concept.md).
// Editors (Sanity roles administrator and editor) edit content directly.
// Curators are invited with the role contributor: they may only propose
// changes as biographySubmission documents, so biography is read-only for them.
import type { CurrentUser } from 'sanity'

export const EDITOR_ROLES = ['administrator', 'editor']

export function isEditorUser(user: Pick<CurrentUser, 'roles'> | null | undefined): boolean {
  return Boolean(user?.roles?.some(r => EDITOR_ROLES.includes(r.name)))
}
