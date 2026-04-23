/**
 * lib/google-drive.ts
 * Pure Google Drive API client — no app logic, no Supabase, no state.
 * All functions require a configured service account.
 */
import 'server-only'
import { google } from 'googleapis'
import { Readable } from 'stream'

// ── Config check ──────────────────────────────────────────────────────────────

export function isDriveConfigured(): boolean {
  return !!(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY &&
    process.env.GOOGLE_SHARED_DRIVE_ID
  )
}

// ── Auth ──────────────────────────────────────────────────────────────────────

function getDriveClient() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  // Private keys are stored with literal \n in env files; restore real newlines
  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, '\n')

  if (!clientEmail || !privateKey) {
    throw new Error(
      'Google Drive is not configured. Set GOOGLE_SERVICE_ACCOUNT_EMAIL and ' +
      'GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY in .env.local'
    )
  }

  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: clientEmail, private_key: privateKey },
    scopes: ['https://www.googleapis.com/auth/drive'],
  })

  return google.drive({ version: 'v3', auth })
}

// ── Folder management ─────────────────────────────────────────────────────────

/**
 * Return the ID of an existing folder with the given name inside `parentId`,
 * or create it if it doesn't exist. Idempotent.
 *
 * For items at the Shared Drive root, pass the drive ID as both
 * `parentId` and `sharedDriveId`.
 */
export async function getOrCreateFolder(
  name: string,
  parentId: string,
  sharedDriveId: string
): Promise<string> {
  const drive = getDriveClient()
  const safeName = name.replace(/'/g, "\\'")

  const { data } = await drive.files.list({
    q: `name='${safeName}' and mimeType='application/vnd.google-apps.folder' and '${parentId}' in parents and trashed=false`,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
    driveId: sharedDriveId,
    corpora: 'drive',
    fields: 'files(id)',
    pageSize: 1,
  })

  if (data.files && data.files.length > 0) {
    return data.files[0].id!
  }

  const { data: folder } = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    },
    supportsAllDrives: true,
    fields: 'id',
  })

  if (!folder.id) throw new Error(`Failed to create Drive folder: ${name}`)
  return folder.id
}

// ── File upload ───────────────────────────────────────────────────────────────

export interface DriveUploadResult {
  fileId: string
  webViewLink: string
  folderId: string
}

export async function uploadFileToDrive({
  buffer,
  filename,
  mimeType,
  folderId,
  sharedDriveId,
}: {
  buffer: Buffer
  filename: string
  mimeType: string
  folderId: string
  sharedDriveId: string
}): Promise<DriveUploadResult> {
  const drive = getDriveClient()

  const { data } = await drive.files.create({
    requestBody: {
      name: filename,
      parents: [folderId],
    },
    media: {
      mimeType,
      body: Readable.from(buffer),
    },
    supportsAllDrives: true,
    fields: 'id,webViewLink',
  })

  if (!data.id || !data.webViewLink) {
    throw new Error('Drive upload succeeded but returned no file ID or webViewLink')
  }

  return {
    fileId: data.id,
    webViewLink: data.webViewLink,
    folderId,
  }
}
