# Create Nextbase CMS App

CLI for easily starting new Nextbase CMS project

When run without a project name inside a compatible existing Next.js, TanStack Start, or
conventional TanStack Router project, the CLI initializes Nextbase CMS in the current project.
Router-only projects are converted to TanStack Start after confirmation.

## Usage

```text

  USAGE

      $ npx create-nextbase-app
      $ npx create-nextbase-app my-project
      $ npx create-nextbase-app -n my-project -t website

  OPTIONS

      -n     my-nextbase-app         Set project name
      -t     template_name          Choose specific template

        Available templates:

        blank                       Blank Template
        blank-tanstack              Blank TanStack Start Template
        website                     Website Template
        ecommerce                   E-commerce Template
        plugin                      Template for creating a Nextbase plugin
        nextbase-demo                Nextbase demo site at https://cms.example.invalid
        nextbase-website             Nextbase website CMS at https://cms.example.invalid

      --use-npm                     Use npm to install dependencies
      --use-yarn                    Use yarn to install dependencies
      --use-pnpm                    Use pnpm to install dependencies
      --no-deps                     Do not install any dependencies
      -h                            Show help
```
