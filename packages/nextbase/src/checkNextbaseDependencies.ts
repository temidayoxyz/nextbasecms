import { checkDependencies } from './utilities/dependencies/dependencyChecker.js'
import { NEXTBASE_PACKAGE_LIST } from './versions/nextbasePackageList.js'

export function checkNextbaseDependencies() {
  const dependencies = [...NEXTBASE_PACKAGE_LIST]

  if (process.env.NEXTBASE_CI_DEPENDENCY_CHECKER !== 'true') {
    dependencies.push('@nextbasecms/plugin-sentry')
  }

  // First load. First check if there are mismatching dependency versions of nextbase packages
  void checkDependencies({
    dependencyGroups: [
      {
        name: 'nextbase',
        dependencies,
        targetVersionDependency: 'nextbase',
      },
    ],
  })
}
