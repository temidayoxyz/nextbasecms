import type { UIField } from 'nextbase'

interface FieldFunctionProps {
  /**
   * Path to the description field to use for the preview
   *
   * @default 'meta.description'
   */
  descriptionPath?: string
  overrides?: Partial<UIField>
  /**
   * Path to the title field to use for the preview
   *
   * @default 'meta.title'
   */
  titlePath?: string
}

type FieldFunction = ({ overrides }: FieldFunctionProps) => UIField

export const PreviewField: FieldFunction = ({ descriptionPath, overrides, titlePath }) => {
  return {
    name: 'preview',
    type: 'ui',
    admin: {
      components: {
        Field: {
          clientProps: {
            descriptionPath,
            titlePath,
          },
          path: '@nextbasecms/plugin-seo/client#PreviewComponent',
        },
      },
    },
    label: 'Preview',
    ...(overrides ?? {}),
  }
}
