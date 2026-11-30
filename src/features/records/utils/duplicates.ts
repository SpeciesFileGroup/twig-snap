export type DuplicateVerdict = 'new' | 'duplicate'

type Code = { identifier: string; format: string }

/**
 * Decides whether a new record is accepted: a code already registered is rejected unless duplicates
 * are allowed. Records without identifier (label only) are always new.
 */
export function checkDuplicate(
  candidate: Code,
  existing: readonly Code[],
  allowDuplicates: boolean,
): DuplicateVerdict {
  if (!candidate.identifier || allowDuplicates) return 'new'
  const exists = existing.some((r) => r.identifier === candidate.identifier && r.format === candidate.format)
  return exists ? 'duplicate' : 'new'
}
