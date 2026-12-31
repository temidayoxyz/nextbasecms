export const slug = 'users'

export const preferencesSlug = 'nextbase-preferences'

export const publicUsersSlug = 'public-users'

export const apiKeysSlug = 'api-keys'

export const passwordMinLengthSlug = 'password-min-length'

export const passwordCustomValidateSlug = 'password-custom-validate'

export const rotateSecretSlug = 'rotate-secret'

export const rotateSecretLoginSlug = 'rotate-secret-login'

// A second api-key collection so rotation tests can control processing order via
// collection order (rotateSecret drains collections in the order passed),
// independent of primary-key type - integer ids order by creation, UUIDs do not.
export const rotateSecretSecondarySlug = 'rotate-secret-secondary'

// A previous NEXTBASE_SECRET kept in the keyring (config.previousSecrets) so
// rotation tests can seed and read data encrypted under it.
export const rotateSecretOldSecret = 'old-nextbase-secret-for-rotation-tests'

export const jwtUsersSlug = 'jwt-users'

export const restrictedRelationshipsSlug = 'restricted-relationships'

export const partialDisableLocalStrategiesSlug = 'partial-disable-local-strategies'

export const namedSaveToJWTValue = 'namedSaveToJWT value'

export const saveToJWTKey = 'x-custom-jwt-property-name'

export const BASE_PATH: '' | `/${string}` = ''
