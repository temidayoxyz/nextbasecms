import { initAdminContext, type InitAdminContextArgs, type AdminContextCache, type PartialAdminContext } from 'nextbase/internal'
import { initAdminContext as initialize, type InitAdminContextArgs as Args } from 'nextbase/internal'

const context = initAdminContext(args as InitAdminContextArgs)
const aliased = initialize(args as Args)
type Cache = AdminContextCache
type PartialContext = PartialAdminContext
