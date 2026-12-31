import type {
  CollectionConfig,
  Field,
  FileData,
  FileHandlerOperation,
  ImageSize,
  NextbaseHandler,
  NextbaseRequest,
  SanitizedCollectionConfig,
  TypeWithID,
  UploadCollectionSlug,
  UploadInstructionsAccess,
  UploadInstructionsCapability,
} from 'nextbase'

export type { FileHandlerOperation } from 'nextbase'

export interface File {
  buffer: Buffer
  filename: string
  filesize: number
  mimeType: string
  tempFilePath?: string
  uploadReference?: unknown
}

export type ClientUploadsConfig = { access?: UploadInstructionsAccess } | boolean

/**
 * Reference to a client-uploaded object, returned by an upload handler and
 * submitted with the document. Always carries the signed receipt; `prefix`
 * locates the stored object.
 */
export type UploadReference = {
  _objectKey?: string
  /** Data the adapter signed into the receipt with `resolveSignedURLKey`. Not stored on the document. */
  adapterData?: Record<string, unknown>
  /** Fields the client added to `uploadReference`. Not verified; check them before use. */
  clientData?: Record<string, unknown>
  prefix: string
  signedReceipt: `${string}.${string}`
}

export type HandleUpload = (args: {
  collection: CollectionConfig
  data: any
  file: File
  req: NextbaseRequest
  /**
   * Pre-resolved storage path (`_objectKey` folded in, contained beneath the collection prefix).
   */
  storageFilePath: string
}) =>
  | Partial<FileData & TypeWithID>
  | Promise<Partial<FileData & TypeWithID>>
  | Promise<void>
  | void

export interface TypeWithPrefix {
  prefix?: string
}

export type HandleDelete = (args: {
  collection: CollectionConfig
  doc: FileData & TypeWithID & TypeWithPrefix
  filename: string
  req: NextbaseRequest
  /**
   * Pre-resolved storage path of the object to delete.
   */
  storageFilePath: string
}) => Promise<void> | void

/** Deletes a stored object without requiring a saved document. */
export type DeleteFile = (args: {
  collection: CollectionConfig
  req: NextbaseRequest
  /** Complete storage path, with prefixes and `_objectKey` already resolved. */
  storageFilePath: string
}) => Promise<void> | void

/** Complete storage keys are resolved before invoking a provider operation. */
export type FileOperationArgs = {
  collection: SanitizedCollectionConfig
  from: string
  mimeType?: string
  req: NextbaseRequest
  to: string
}

export type CopyFile = (args: FileOperationArgs) => Promise<void>
export type MoveFile = (args: FileOperationArgs) => Promise<void>

export type GenerateURL = (args: {
  collection: CollectionConfig
  data: any
  filename: string
  prefix?: string
}) => Promise<string> | string

export type StaticHandler = (
  req: NextbaseRequest,
  args: {
    doc?: TypeWithID
    headers?: Headers
    params: {
      collection: string
      filename: string
      /** True when the request asks for the original with `?original=true`. */
      isOriginal?: boolean
      operation?: FileHandlerOperation
      prefix?: string
      uploadReference?: unknown
    }
  },
) => Promise<Response> | Response

export interface GeneratedAdapter {
  /** Preserve object metadata and fail if `to` already exists. Rename retains `from` for history. */
  copyFile: CopyFile
  deleteFile: DeleteFile
  /**
   * Additional fields to be injected into the base collection and image sizes
   */
  fields?: Field[]
  /**
   * Generates the public URL for a file
   */
  generateURL?: GenerateURL
  handleDelete: HandleDelete
  handleUpload: HandleUpload
  moveFile?: MoveFile
  name: string
  onInit?: () => Promise<void> | void
  staticHandler: StaticHandler
  /** Reads source files by path when staging server-mediated uploads. */
  supportsTempFiles?: boolean
  /** Generates upload instructions when supported. */
  uploadInstructions?: {
    adminHandler?: {
      path: string
      props?: Record<string, unknown>
    }
    enabled: boolean
    endpoint?: {
      handler: NextbaseHandler
      path: `/${string}`
    }
  } & UploadInstructionsCapability
}

export type Adapter = (args: { collection: CollectionConfig; prefix?: string }) => GeneratedAdapter

export type AllowList = Array<{
  hostname: string
  pathname?: string
  port?: string
  protocol?: 'http' | 'https'
  search?: string
}>

export type GenerateFileURL = (args: {
  collection: CollectionConfig
  filename: string
  prefix?: string
  size?: ImageSize
}) => Promise<string> | string

export interface CollectionOptions {
  adapter: Adapter | null
  disableLocalStorage?: boolean
  disableNextbaseAccessControl?: true
  generateFileURL?: GenerateFileURL
  prefix?: string
}

export interface PluginOptions {
  collections: Partial<Record<UploadCollectionSlug, CollectionOptions>>
  /**
   * Whether or not to enable the plugin
   *
   * Default: true
   */
  enabled?: boolean
  /**
   * When true (compositional prefixes), the stored `prefix` field is only the
   * document-level segment; the collection prefix comes from plugin options and
   * must not be pre-filled as the field default.
   *
   * Set by storage adapters that support compositional prefixes (e.g. S3, Azure, R2, Vercel Blob, GCS).
   *
   * @default false
   */
  useCompositePrefixes?: boolean
}
