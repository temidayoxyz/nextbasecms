import type { Command } from 'commander'

/**
 * Sends both help syntaxes through Nextbase's `help` command.
 *
 * For example, `nextbase info --help --json` becomes
 * `nextbase help info --json`, so both forms use the same handler and output.
 */
export const normalizeHelpArguments = ({
  args,
  cli,
}: {
  args: string[]
  cli: Command
}): string[] => {
  // Arguments after `--` belong to the program called by the Nextbase command.
  // For example, `nextbase build -- --help` must show the framework's help,
  // while `nextbase build --help` must show Nextbase's build-command help.
  const separatorPosition = args.indexOf('--', 2)
  const nextbaseArguments = args.slice(2, separatorPosition === -1 ? args.length : separatorPosition)

  if (!nextbaseArguments.includes('--help') && !nextbaseArguments.includes('-h')) {
    return args
  }

  const selectedCommand = nextbaseArguments
    .map((argument) =>
      cli.commands.find(
        (command) => command.name() === argument || command.aliases().includes(argument),
      ),
    )
    .find((command) => command !== undefined)

  if (selectedCommand?.name() === 'help') {
    return args
  }

  const [executable, script] = args

  if (!executable || !script) {
    return args
  }

  return [
    executable,
    script,
    'help',
    ...(selectedCommand ? [selectedCommand.name()] : []),
    ...nextbaseArguments.filter((argument) => argument === '--json' || argument === '--no-json'),
  ]
}
